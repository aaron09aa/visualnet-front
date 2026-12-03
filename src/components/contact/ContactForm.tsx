import { submitContactOnce } from '../../lib/delivery';
import { contactRequest, quoteExtension, uploadQuote } from '../../lib/quotes';
import { useState, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { sendEmail } from '../../lib/email';
import { Upload, X, FileText } from 'lucide-react';

const ContactForm = () => {
    const sending = useRef(false);
    const [sent, setSent] = useState(false);
    const [emailWarning, setEmailWarning] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [data, setData] = useState({
        name: "",
        email: "",
        phone: "",
        company: "",
        project_type: "",
        message: "",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setData({ ...data, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            // Validar tamaño (máximo 5MB)
            if (selectedFile.size > 5 * 1024 * 1024) {
                setError("El archivo no debe superar 5MB");
                return;
            }
            // Validar tipo
            const allowedTypes = [
                'application/pdf',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            ];
            if (!allowedTypes.includes(selectedFile.type)) {
                setError("Solo se permiten archivos PDF o Excel");
                return;
            }
            setFile(selectedFile);
            setError("");
        }
    };

    const removeFile = () => {
        setFile(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (sending.current) return;
        sending.current = true;
        setLoading(true); setEmailWarning(false); setError('');
        try {
            const extension = file ? quoteExtension(file, 5 * 1024 * 1024) : null;
            const requestId = await contactRequest(data, file);
            const path = file ? 'contact/' + requestId + '/' + requestId + '.' + extension : null;
            if (file && path) await uploadQuote(path, file);
            const result = await submitContactOnce({
                insert: async () => {
                    const { error } = await supabase.from('contact_messages').insert([{
                        ...data, request_id: requestId, attachment_path: path,
                        attachment_name: file?.name || null, attachment_type: file?.type || null,
                    }]);
                    return error;
                },
                notify: () => sendEmail(
                    import.meta.env.VITE_EMAILJS_SERVICE_ID,
                    import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
                    { from_name: data.name, from_email: data.email, phone: data.phone,
                        company: data.company, project_type: data.project_type, message: data.message,
                        attachment: file ? 'Archivo privado disponible en el panel: ' + file.name : 'Sin adjuntos' },
                    import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
                ),
            });
            setEmailWarning(result !== 'notified');
            setSent(true);
            setData({ name: '', email: '', phone: '', company: '', project_type: '', message: '' });
            setFile(null);
        } catch {
            setError('No pudimos confirmar el registro. Reintenta con los mismos datos; conservaremos el identificador para evitar duplicados.');
        } finally { setLoading(false); sending.current = false; }
    };

    return (
        <section className="py-16 bg-gray-50 dark:bg-gray-900">
            <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md">
                <h2 className="text-3xl font-bold mb-6 text-center dark:text-white">Contacto</h2>

                {sent && (
                    <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
                        ¡Mensaje enviado con éxito! Recibirás una respuesta pronto.
                    </div>
                )}

                {emailWarning && <p role="status" className="mb-4 text-amber-700">Tu mensaje está guardado. No confirmamos una nueva notificación por correo; no necesitas reenviarlo.</p>}

                {error && (
                    <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}><fieldset disabled={loading}>
                    <div className="mb-4">
                        <label className="block text-gray-700 dark:text-gray-300 mb-2" htmlFor="contact-name">Nombre *</label>
                        <input
                            type="text"
                            id="contact-name"
                            name="name" maxLength={200}
                            value={data.name}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2 rounded-lg"
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-gray-700 dark:text-gray-300 mb-2" htmlFor="contact-email">Email *</label>
                        <input
                            type="email"
                            id="contact-email"
                            name="email" maxLength={320}
                            value={data.email}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2 rounded-lg"
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-gray-700 dark:text-gray-300 mb-2" htmlFor="contact-phone">Teléfono</label>
                        <input
                            type="tel"
                            id="contact-phone"
                            name="phone" maxLength={40}
                            value={data.phone}
                            onChange={handleChange}
                            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2 rounded-lg"
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-gray-700 dark:text-gray-300 mb-2" htmlFor="contact-company">Empresa</label>
                        <input
                            type="text"
                            id="contact-company"
                            name="company" maxLength={200}
                            value={data.company}
                            onChange={handleChange}
                            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2 rounded-lg"
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-gray-700 dark:text-gray-300 mb-2" htmlFor="contact-project_type">Tipo de Proyecto</label>
                        <select
                            id="contact-project_type"
                            name="project_type"
                            value={data.project_type}
                            onChange={handleChange}
                            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2 rounded-lg"
                        >
                            <option value="">Selecciona una opción</option>
                            <option value="Residencial">Residencial</option>
                            <option value="Comercial">Comercial</option>
                            <option value="Hotelería">Hotelería</option>
                            <option value="Educación">Educación</option>
                            <option value="Otro">Otro</option>
                        </select>
                    </div>

                    <div className="mb-6">
                        <label className="block text-gray-700 dark:text-gray-300 mb-2" htmlFor="contact-message">Mensaje *</label>
                        <textarea
                            id="contact-message"
                            name="message" maxLength={10000}
                            value={data.message}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2 rounded-lg"
                            rows={4}
                        />
                    </div>

                    {/* Adjuntar archivo */}
                    <div className="mb-6">
                        <label className="block text-gray-700 dark:text-gray-300 mb-2">
                            Adjuntar archivo (PDF o Excel) - Opcional
                        </label>

                        {!file ? (
                            <label className="flex items-center justify-center w-full border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 cursor-pointer hover:border-primary dark:hover:border-secondary transition-colors">
                                <div className="text-center">
                                    <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Clic para seleccionar archivo
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                        PDF o Excel (máx. 5MB)
                                    </p>
                                </div>
                                <input
                                    type="file"
                                    accept=".pdf,.xls,.xlsx"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                            </label>
                        ) : (
                            <div className="flex items-center justify-between bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <FileText className="w-6 h-6 text-primary" />
                                    <div>
                                        <p className="text-sm font-medium dark:text-white">{file.name}</p>
                                        <p className="text-xs text-gray-500">
                                            {(file.size / 1024 / 1024).toFixed(2)} MB
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={removeFile}
                                    className="text-red-600 hover:text-red-700"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-primary text-white py-3 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                        {loading ? "Enviando..." : "Enviar"}
                    </button>
                </fieldset></form>
            </div>
        </section>
    );
};

export default ContactForm;