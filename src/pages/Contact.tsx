import ContactHero from '../components/contact/ContactHero';
import ContactInfo from '../components/contact/ContactInfo';
import ContactForm from '../components/contact/ContactForm';
import ContactMap from '../components/contact/ContactMap';
import { isShowcase } from '../lib/showcase';

const Contact = () => {
    return (
        <>
            <ContactHero />
            <ContactInfo />
            <ContactForm />
            {!isShowcase && <ContactMap />}
        </>
    );
};

export default Contact;
