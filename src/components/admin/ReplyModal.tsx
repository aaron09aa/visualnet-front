import { useState, useRef } from 'react';
import { X, Send, Upload, FileText } from 'lucide-react';
import { sendEmail } from '../../lib/email';
import { supabase } from '../../lib/supabase';
import { deliverReply } from '../../lib/delivery';
import { quoteExtension, uploadQuote, signedQuote, EMAIL_LINK_SECONDS } from '../../lib/quotes';

interface ReplyModalProps {
    message: {
        id: string;
        name: string;
        email: string;
        project_type: string;
        message: string;
    };
    onClose: () => void;
    onSuccess: () => void;
}

const ReplyModal = ({ message, onClose, onSuccess }: ReplyModalProps) => {
    const [replyText, setReplyText] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const sending = useRef(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            if (selectedFile.size > 10 * 1024 * 1024) {
                setError("El archivo no debe superar 10MB");
                return;
            }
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
            setError('');
        }
    };

    const handleSend = async () => {
        if (sending.current || !replyText.trim()) return;
        sending.current = true; setLoading(true); setError('');
        try {
            const attempt = crypto.randomUUID();
            const path = file ? 'replies/' + message.id + '/' + attempt + '.' + quoteExtension(file, 10 * 1024 * 1024) : null;
            let attachmentUrl = '';
            // Prepare attachment before claiming: no email has been sent if this fails.
            if (file && path) {
                await uploadQuote(path, file);
                attachmentUrl = await signedQuote(path, EMAIL_LINK_SECONDS);
            }
            const result = await deliverReply({
                claim: async () => {
                    const { data, error } = await supabase.rpc('begin_reply', {
                        p_message_id: message.id, p_attempt: attempt, p_text: replyText, p_path: path,
                    });
                    if (error) throw error;
                    return data === true;
                },
                send: () => sendEmail(
                    import.meta.env.VITE_EMAILJS_SERVICE_ID,
                    import.meta.env.VITE_EMAILJS_REPLY_TEMPLATE_ID,
                    { to_email: message.email, to_name: message.name,
                        reply_message: replyText + (attachmentUrl ? '\n\nEl enlace del archivo vence en 7 días. Solicita uno nuevo si lo necesitas después.' : ''),
                        project_type: message.project_type || 'No especificado', original_message: message.message,
                        attachment_link: attachmentUrl ? 'Archivo adjunto (válido 7 días): ' + attachmentUrl : '' },
                    import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
                ),
                finish: async sent => {
                    const { data, error } = await supabase.rpc('finish_reply', {
                        p_message_id: message.id, p_attempt: attempt, p_sent: sent,
                    });
                    if (error) throw error;
                    return data === true;
                },
            });
            if (result === 'sent') alert('Email aceptado y respuesta registrada.');
            else alert(result === 'blocked' ? 'Este mensaje ya tiene una respuesta o un envío pendiente. Revisa su estado.' : 'El resultado del envío necesita revisión. No lo reenvíes sin comprobar el historial de EmailJS o la carpeta Enviados.');
            onSuccess(); onClose();
        } catch {
            setError('No se inició un nuevo envío. Actualiza el panel y comprueba el estado antes de reintentar.');
        } finally { sending.current = false; setLoading(false); }
    };

    return (
        <div role="dialog" aria-modal="true" aria-labelledby="reply-title" className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b dark:border-gray-700 flex items-center justify-between">
                    <h3 id="reply-title" className="text-2xl font-bold dark:text-white">Responder a {message.name}</h3>
                    <button aria-label="Cerrar respuesta" disabled={loading}
                            onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:text-gray-400">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6">
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-6">
                        <h4 className="font-semibold mb-2 dark:text-white">Mensaje original:</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                            <strong>Email:</strong> {message.email}
                        </p>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                            <strong>Tipo:</strong> {message.project_type || 'No especificado'}
                        </p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                            <strong>Mensaje:</strong> {message.message}
                        </p>
                    </div>

                    <div className="mb-4">
                        <label htmlFor="reply-text" className="block text-gray-700 dark:text-gray-300 font-medium mb-2">
                            Tu respuesta:
                        </label>
                        <textarea
                            id="reply-text"
                            maxLength={10000}
                            disabled={loading}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            rows={8}
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Escribe tu respuesta aquí..."
                        />
                    </div>

                    {/* Adjuntar archivo */}
                    <div className="mb-6">
                        <label className="block text-gray-700 dark:text-gray-300 font-medium mb-2">
                            Adjuntar cotización (opcional)
                        </label>
                        {!file ? (
                            <label className="flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 cursor-pointer hover:border-primary">
                                <div className="text-center">
                                    <Upload className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                                    <p className="text-sm text-gray-600 dark:text-gray-400">PDF o Excel (máx. 10MB)</p>
                                </div>
                                <input
                                    disabled={loading}
                                    type="file"
                                    accept=".pdf,.xls,.xlsx"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                            </label>
                        ) : (
                            <div className="flex items-center justify-between bg-gray-100 dark:bg-gray-700 p-3 rounded-lg">
                                <div className="flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-primary" />
                                    <span className="text-sm dark:text-white">{file.name}</span>
                                </div>
                                <button disabled={loading} onClick={() => setFile(null)} className="text-red-600">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        )}
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                            {error}
                        </div>
                    )}

                    <div className="flex gap-3">
                        <button
                            disabled={loading}
                            onClick={onClose}
                            className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-3 rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleSend}
                            disabled={loading}
                            className="flex-1 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <Send className="w-5 h-5" />
                            {loading ? 'Enviando...' : 'Enviar Respuesta'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReplyModal;
