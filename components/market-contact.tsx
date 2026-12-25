import Image from 'next/image';
import { ContactDemoForm } from './contact-footer-forms';
import styles from './contact-footer.module.css';

/** The image is decorative; the functional content is the localized form. */
export function MarketContact() {
  return <section className={styles.contactSection} id="contact">
    <Image className={styles.contactImage} src="/images/contact-captain-salmon.webp" alt="" width={1942} height={809} loading="lazy" unoptimized />
    <ContactDemoForm />
  </section>;
}
