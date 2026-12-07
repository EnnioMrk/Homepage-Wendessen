import { notFound } from 'next/navigation';
import ContactPersonCard from '../../components/ContactPersonCard';
import {
    getMemberBySlug,
    getAllMemberSlugs,
    type TeamMember,
} from '@/lib/constants/members';
import { getContactByName } from '@/lib/database';
import type { ContactListItem } from '@/lib/database';

export async function generateStaticParams() {
    const slugs = getAllMemberSlugs();
    return slugs.map((slug) => ({
        slug: slug,
    }));
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const contact = getMemberBySlug(slug);

    if (!contact) {
        return {
            title: 'Kontakt nicht gefunden',
            description: 'Die angeforderte Kontaktseite wurde nicht gefunden.',
        };
    }

    return {
        title: `Kontakt ${contact.name} - ${contact.position || contact.role} Wendessen`,
        description: `Kontaktinformationen von ${contact.name}, ${contact.position || contact.role} von Wendessen. Telefon, E-Mail und Adresse.`,
    };
}

type ContactInfo = NonNullable<TeamMember['contactInfo']>;

/**
 * The contact record in the database is the source of truth for the admin
 * edited fields. The static record supplies the details that the database does
 * not store, such as the date of birth.
 */
function mergeContactInfo(
    base: ContactInfo,
    record: ContactListItem | null
): ContactInfo {
    if (!record) {
        return base;
    }

    const phone = record.phones.find((entry) => entry.type === 'phone')?.value;
    const mobile = record.phones.find((entry) => entry.type === 'mobile')?.value;

    return {
        ...base,
        address: record.addresses[0] ?? base.address,
        phone: phone ?? base.phone,
        mobile: mobile ?? base.mobile,
        email: record.emails[0] ?? base.email,
    };
}

export default async function ContactPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const contact = getMemberBySlug(slug);

    if (!contact || !contact.contactInfo) {
        notFound();
    }

    const record = await getContactByName(contact.name);
    const contactInfo = mergeContactInfo(contact.contactInfo, record);

    return (
        <ContactPersonCard
            name={contact.name}
            title={contact.position || contact.role}
            subtitle={contact.subtitle}
            birthYear={contact.birthYear || 0}
            profession={contact.profession || ''}
            imageSrc={contact.imageSrc || ''}
            imageAlt={contact.imageAlt || contact.name}
            contactInfo={contactInfo}
        />
    );
}
