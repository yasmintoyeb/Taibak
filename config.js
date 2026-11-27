// Supabase: Project Settings -> API. Use the "anon / public" key ONLY (never service_role).
window.CMS_CONFIG = {
  SUPABASE_URL: "https://wjnfoecrwjcgbpvarltj.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_ZO6IQYQ-gM88bpPdjKKvRw_seJEETas",
  BUCKET: "site-images"
};

// Parts of index.html the admin can edit. Add more by copying a line.
// sel = CSS selector of the element on index.html
window.CMS_FIELDS = {
  text: [
    { key: "hero_text",       label: "Home: intro paragraph",      sel: ".hero-copy > p", multiline: true },
    { key: "about_intro",     label: "About: intro line",          sel: "#about .section-heading p", multiline: true },
    { key: "about_title",     label: "About: heading",             sel: ".about-content h3" },
    { key: "about_text",      label: "About: main paragraph",      sel: ".about-content > p:not(.notice)", multiline: true },
    { key: "programs_intro",  label: "Programs: intro line",       sel: "#programs .section-heading p", multiline: true },
    { key: "donation_text",   label: "Donation card: text",        sel: ".donation-card p", multiline: true },
    { key: "contact_address", label: "Contact: address",           sel: ".contact-info .contact-line:nth-child(1) small" },
    { key: "contact_phone",   label: "Contact: phone",             sel: ".contact-info .contact-line:nth-child(2) small" },
    { key: "contact_email",   label: "Contact: email",             sel: ".contact-info .contact-line:nth-child(3) small" }
  ],
  images: [
    { key: "about_image",  label: "About: image",            sel: ".about-image img" },
    { key: "donation_qr",  label: "Donation QR code",        sel: ".donation-qr" },
    { key: "activity_1",   label: "Activity photo 1",        sel: ".activity-gallery-grid figure:nth-child(1) img" },
    { key: "activity_2",   label: "Activity photo 2",        sel: ".activity-gallery-grid figure:nth-child(2) img" },
    { key: "activity_3",   label: "Activity photo 3",        sel: ".activity-gallery-grid figure:nth-child(3) img" },
    { key: "hero_person_1", label: "Home circle photo 1",    sel: ".people-orbit .orbit-person:nth-child(1) img" },
    { key: "hero_person_2", label: "Home circle photo 2",    sel: ".people-orbit .orbit-person:nth-child(2) img" },
    { key: "hero_person_3", label: "Home circle photo 3",    sel: ".people-orbit .orbit-person:nth-child(3) img" },
    { key: "hero_person_4", label: "Home circle photo 4",    sel: ".people-orbit .orbit-person:nth-child(4) img" },
    { key: "hero_person_5", label: "Home circle photo 5",    sel: ".people-orbit .orbit-person:nth-child(5) img" },
    { key: "hero_person_6", label: "Home circle photo 6",    sel: ".people-orbit .orbit-person:nth-child(6) img" }
  ]
};
