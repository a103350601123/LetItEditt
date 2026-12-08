/* CV & Resume Builder — languages, template catalogue and section model.
 *
 * Templates are real layout configurations, not recolours. Each one combines a
 * distinct header, column structure, section heading, entry rhythm, photo frame
 * and type pairing. The same configuration drives the preview, the PDF and the
 * DOCX structure so the three do not drift apart.
 */

export const LANGUAGES = [
  {
    code: 'en', name: 'English', native: 'English', locale: 'en-GB', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profile', experience: 'Work Experience', education: 'Education', skills: 'Skills',
      projects: 'Projects', certifications: 'Certifications', languages: 'Languages',
      achievements: 'Achievements', awards: 'Awards', volunteer: 'Volunteer Experience',
      references: 'References', custom: 'Custom Section', additional: 'Additional Information',
      contact: 'Contact', present: 'Present',
      page: 'Page', of: 'of'
    }
  },
  {
    code: 'es', name: 'Spanish', native: 'Español', locale: 'es-ES', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Perfil', experience: 'Experiencia laboral', education: 'Formación académica', skills: 'Habilidades',
      projects: 'Proyectos', certifications: 'Certificaciones', languages: 'Idiomas',
      achievements: 'Logros', awards: 'Premios', volunteer: 'Experiencia voluntaria',
      references: 'Referencias', custom: 'Sección personalizada', additional: 'Información adicional',
      contact: 'Contacto', present: 'Actualidad',
      page: 'Página', of: 'de'
    }
  },
  {
    code: 'fr', name: 'French', native: 'Français', locale: 'fr-FR', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profil', experience: 'Expérience professionnelle', education: 'Formation', skills: 'Compétences',
      projects: 'Projets', certifications: 'Certifications', languages: 'Langues',
      achievements: 'Réalisations', awards: 'Distinctions', volunteer: 'Bénévolat',
      references: 'Références', custom: 'Section personnalisée', additional: 'Informations complémentaires',
      contact: 'Contact', present: 'Présent',
      page: 'Page', of: 'sur'
    }
  },
  {
    code: 'de', name: 'German', native: 'Deutsch', locale: 'de-DE', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profil', experience: 'Berufserfahrung', education: 'Ausbildung', skills: 'Kenntnisse',
      projects: 'Projekte', certifications: 'Zertifizierungen', languages: 'Sprachen',
      achievements: 'Erfolge', awards: 'Auszeichnungen', volunteer: 'Ehrenamt',
      references: 'Referenzen', custom: 'Benutzerdefinierter Abschnitt', additional: 'Zusätzliche Informationen',
      contact: 'Kontakt', present: 'Heute',
      page: 'Seite', of: 'von'
    }
  },
  {
    code: 'pt', name: 'Portuguese', native: 'Português', locale: 'pt-PT', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Perfil', experience: 'Experiência profissional', education: 'Formação', skills: 'Competências',
      projects: 'Projetos', certifications: 'Certificações', languages: 'Idiomas',
      achievements: 'Conquistas', awards: 'Prémios', volunteer: 'Voluntariado',
      references: 'Referências', custom: 'Secção personalizada', additional: 'Informação adicional',
      contact: 'Contacto', present: 'Atual',
      page: 'Página', of: 'de'
    }
  },
  {
    code: 'it', name: 'Italian', native: 'Italiano', locale: 'it-IT', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profilo', experience: 'Esperienza professionale', education: 'Formazione', skills: 'Competenze',
      projects: 'Progetti', certifications: 'Certificazioni', languages: 'Lingue',
      achievements: 'Risultati', awards: 'Premi', volunteer: 'Volontariato',
      references: 'Referenze', custom: 'Sezione personalizzata', additional: 'Informazioni aggiuntive',
      contact: 'Contatti', present: 'Presente',
      page: 'Pagina', of: 'di'
    }
  },
  {
    code: 'nl', name: 'Dutch', native: 'Nederlands', locale: 'nl-NL', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profiel', experience: 'Werkervaring', education: 'Opleiding', skills: 'Vaardigheden',
      projects: 'Projecten', certifications: 'Certificaten', languages: 'Talen',
      achievements: 'Prestaties', awards: 'Onderscheidingen', volunteer: 'Vrijwilligerswerk',
      references: 'Referenties', custom: 'Aangepaste sectie', additional: 'Aanvullende informatie',
      contact: 'Contact', present: 'Heden',
      page: 'Pagina', of: 'van'
    }
  },
  {
    code: 'pl', name: 'Polish', native: 'Polski', locale: 'pl-PL', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profil', experience: 'Doświadczenie zawodowe', education: 'Wykształcenie', skills: 'Umiejętności',
      projects: 'Projekty', certifications: 'Certyfikaty', languages: 'Języki',
      achievements: 'Osiągnięcia', awards: 'Nagrody', volunteer: 'Wolontariat',
      references: 'Referencje', custom: 'Sekcja niestandardowa', additional: 'Dodatkowe informacje',
      contact: 'Kontakt', present: 'Obecnie',
      page: 'Strona', of: 'z'
    }
  },
  {
    code: 'tr', name: 'Turkish', native: 'Türkçe', locale: 'tr-TR', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profil', experience: 'İş Deneyimi', education: 'Eğitim', skills: 'Beceriler',
      projects: 'Projeler', certifications: 'Sertifikalar', languages: 'Diller',
      achievements: 'Başarılar', awards: 'Ödüller', volunteer: 'Gönüllü Deneyim',
      references: 'Referanslar', custom: 'Özel Bölüm', additional: 'Ek Bilgiler',
      contact: 'İletişim', present: 'Günümüz',
      page: 'Sayfa', of: '/'
    }
  },
  {
    code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', locale: 'id-ID', dir: 'ltr', script: 'Latin',
    font: '"Segoe UI", Arial, sans-serif',
    labels: {
      summary: 'Profil', experience: 'Pengalaman Kerja', education: 'Pendidikan', skills: 'Keterampilan',
      projects: 'Proyek', certifications: 'Sertifikasi', languages: 'Bahasa',
      achievements: 'Pencapaian', awards: 'Penghargaan', volunteer: 'Pengalaman Relawan',
      references: 'Referensi', custom: 'Bagian Kustom', additional: 'Informasi Tambahan',
      contact: 'Kontak', present: 'Sekarang',
      page: 'Halaman', of: 'dari'
    }
  },
  {
    code: 'ar', name: 'Arabic', native: 'العربية', locale: 'ar', dir: 'rtl', script: 'Arabic',
    font: '"Segoe UI", "Tahoma", "Arial", sans-serif',
    labels: {
      summary: 'الملف الشخصي', experience: 'الخبرة العملية', education: 'التعليم', skills: 'المهارات',
      projects: 'المشاريع', certifications: 'الشهادات', languages: 'اللغات',
      achievements: 'الإنجازات', awards: 'الجوائز', volunteer: 'العمل التطوعي',
      references: 'المراجع', custom: 'قسم مخصص', additional: 'معلومات إضافية',
      contact: 'معلومات الاتصال', present: 'حتى الآن',
      page: 'صفحة', of: 'من'
    }
  },
  {
    code: 'he', name: 'Hebrew', native: 'עברית', locale: 'he', dir: 'rtl', script: 'Hebrew',
    font: '"Segoe UI", "Arial", sans-serif',
    labels: {
      summary: 'פרופיל', experience: 'ניסיון תעסוקתי', education: 'השכלה', skills: 'כישורים',
      projects: 'פרויקטים', certifications: 'הסמכות', languages: 'שפות',
      achievements: 'הישגים', awards: 'פרסים', volunteer: 'ניסיון התנדבותי',
      references: 'המלצות', custom: 'קטע מותאם', additional: 'מידע נוסף',
      contact: 'יצירת קשר', present: 'הווה',
      page: 'עמוד', of: 'מתוך'
    }
  }
];

export function getLanguage(code) {
  return LANGUAGES.find((language) => language.code === code) || LANGUAGES[0];
}

/* ------------------------------------------------------------------------- */
/* Section model                                                             */
/* ------------------------------------------------------------------------- */

export const SECTION_TYPES = [
  { type: 'experience', labelKey: 'experience', icon: '💼' },
  { type: 'education', labelKey: 'education', icon: '🎓' },
  { type: 'skills', labelKey: 'skills', icon: '⚡' },
  { type: 'projects', labelKey: 'projects', icon: '🚀' },
  { type: 'certifications', labelKey: 'certifications', icon: '📜' },
  { type: 'languages', labelKey: 'languages', icon: '🌐' },
  { type: 'achievements', labelKey: 'achievements', icon: '🏆' },
  { type: 'additional', labelKey: 'additional', icon: '📝' },
  { type: 'awards', labelKey: 'awards', icon: '🎖️' },
  { type: 'volunteer', labelKey: 'volunteer', icon: '🤝' },
  { type: 'references', labelKey: 'references', icon: '📇' },
  { type: 'custom', labelKey: 'custom', icon: '✳️' }
];

export const ENTRY_FIELDS = {
  experience: [
    { key: 'role', label: 'Job title', placeholder: 'Senior Product Designer' },
    { key: 'company', label: 'Company', placeholder: 'Northwind Studio' },
    { key: 'location', label: 'Location', placeholder: 'London, UK' },
    { key: 'start', label: 'Start', placeholder: '2021-03' },
    { key: 'end', label: 'End', placeholder: 'Present' },
    { key: 'bullets', label: 'Highlights (one per line)', placeholder: 'Led a team of four designers\nIncreased activation by 18%', multiline: true }
  ],
  education: [
    { key: 'degree', label: 'Degree', placeholder: 'BA (Hons) Graphic Design' },
    { key: 'institution', label: 'Institution', placeholder: 'University of the Arts London' },
    { key: 'location', label: 'Location', placeholder: 'London, UK' },
    { key: 'start', label: 'Start', placeholder: '2012-09' },
    { key: 'end', label: 'End', placeholder: '2015-06' },
    { key: 'details', label: 'Details', placeholder: 'First-class honours · Dissertation on editorial systems', multiline: true }
  ],
  projects: [
    { key: 'name', label: 'Project', placeholder: 'Atlas design system' },
    { key: 'role', label: 'Role', placeholder: 'Design lead' },
    { key: 'link', label: 'Link', placeholder: 'atlas.example.com' },
    { key: 'start', label: 'Start', placeholder: '2023' },
    { key: 'end', label: 'End', placeholder: '2024' },
    { key: 'description', label: 'Description', placeholder: 'A component library used by six product teams.', multiline: true }
  ],
  certifications: [
    { key: 'name', label: 'Certification', placeholder: 'Google UX Design Certificate' },
    { key: 'issuer', label: 'Issuer', placeholder: 'Google' },
    { key: 'year', label: 'Year', placeholder: '2023' }
  ],
  achievements: [
    { key: 'title', label: 'Achievement', placeholder: 'Design team of the year' },
    { key: 'year', label: 'Year', placeholder: '2024' },
    { key: 'description', label: 'Description', placeholder: 'Recognised for rebuilding the onboarding journey.', multiline: true }
  ],
  awards: [
    { key: 'title', label: 'Award', placeholder: 'D&AD Wood Pencil' },
    { key: 'issuer', label: 'Issuer', placeholder: 'D&AD' },
    { key: 'year', label: 'Year', placeholder: '2022' },
    { key: 'description', label: 'Description', placeholder: 'Editorial identity for a cultural archive.', multiline: true }
  ],
  volunteer: [
    { key: 'role', label: 'Role', placeholder: 'Mentor' },
    { key: 'organization', label: 'Organisation', placeholder: 'Designers Without Borders' },
    { key: 'location', label: 'Location', placeholder: 'Remote' },
    { key: 'start', label: 'Start', placeholder: '2022' },
    { key: 'end', label: 'End', placeholder: 'Present' },
    { key: 'description', label: 'Description', placeholder: 'Mentored early-career designers for two hours a month.', multiline: true }
  ],
  references: [
    { key: 'name', label: 'Name', placeholder: 'Jordan Lee' },
    { key: 'role', label: 'Role', placeholder: 'Design Director' },
    { key: 'contact', label: 'Contact', placeholder: 'jordan.lee@example.com' }
  ],
  custom: [
    { key: 'heading', label: 'Heading', placeholder: 'Speaking' },
    { key: 'subheading', label: 'Subheading', placeholder: 'Conference talk' },
    { key: 'description', label: 'Description', placeholder: 'Add the details you want to show.', multiline: true }
  ]
};

export function sectionDefaults(type, language) {
  const lang = getLanguage(language);
  const meta = SECTION_TYPES.find((item) => item.type === type) || SECTION_TYPES[SECTION_TYPES.length - 1];
  const title = lang.labels[meta.labelKey] || meta.labelKey;
  return {
    id: `sec-${type}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    title,
    visible: true,
    entries: [],
    items: [],
    text: ''
  };
}

export function blankEntry(type) {
  const fields = ENTRY_FIELDS[type] || ENTRY_FIELDS.custom;
  const entry = { id: `entry-${Math.random().toString(36).slice(2, 9)}` };
  fields.forEach((field) => { entry[field.key] = ''; });
  return entry;
}

export function defaultSections(language) {
  return ['experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'additional']
    .map((type) => sectionDefaults(type, language));
}

export function emptyResume(language = 'en') {
  const lang = getLanguage(language);
  return {
    personal: {
      fullName: '',
      jobTitle: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      linkedin: '',
      summary: ''
    },
    sections: defaultSections(language),
    photo: { src: '', zoom: 1, offsetX: 0, offsetY: 0, shape: 'circle' },
    language,
    template: 'modern-blue',
    updatedAt: new Date().toISOString(),
    labels: lang.labels
  };
}

/* Demo content is used only for template thumbnails and the explicit
 * "Load example content" action. It is never presented as the user's own. */
export function sampleResume(language = 'en') {
  const lang = getLanguage(language);
  const section = (type, entries, extra = {}) => ({
    ...sectionDefaults(type, language),
    title: lang.labels[type] || type,
    entries,
    ...extra
  });
  return {
    personal: {
      fullName: 'Alex Morgan',
      jobTitle: 'Senior Product Designer',
      email: 'alex.morgan@example.com',
      phone: '+44 20 7946 0288',
      location: 'London, UK',
      website: 'alexmorgan.design',
      linkedin: 'linkedin.com/in/alexmorgan',
      summary: 'Product designer with eight years of experience turning complex services into clear, accessible interfaces. Comfortable leading discovery, shaping design systems and working closely with engineering and research.'
    },
    sections: [
      section('experience', [
        {
          id: 'demo-e1', role: 'Senior Product Designer', company: 'Northwind Studio', location: 'London, UK',
          start: '2021-03', end: 'Present',
          bullets: 'Led a four-person design team across a B2B analytics platform.\nRebuilt onboarding and raised activation by 18% in two quarters.\nIntroduced an accessibility review that reduced critical issues by 70%.'
        },
        {
          id: 'demo-e2', role: 'Product Designer', company: 'Fieldnote', location: 'Manchester, UK',
          start: '2018-06', end: '2021-02',
          bullets: 'Designed the first mobile release of a field-research product.\nPartnered with research to run 40+ interviews and usability sessions.'
        }
      ]),
      section('education', [
        {
          id: 'demo-ed1', degree: 'BA (Hons) Graphic Design', institution: 'University of the Arts London',
          location: 'London, UK', start: '2012-09', end: '2015-06',
          details: 'First-class honours. Dissertation on editorial systems and public information.'
        }
      ]),
      section('skills', [], { items: ['Product strategy', 'Interaction design', 'Design systems', 'Accessibility', 'Figma', 'Prototyping', 'Research', 'Facilitation'] }),
      section('projects', [
        {
          id: 'demo-p1', name: 'Atlas design system', role: 'Design lead', link: 'atlas.example.com',
          start: '2023', end: '2024',
          description: 'A component library and token pipeline used by six product teams. Reduced design-to-development handoff time by a third.'
        }
      ]),
      section('certifications', [
        { id: 'demo-c1', name: 'Google UX Design Certificate', issuer: 'Google', year: '2023' }
      ]),
      section('languages', [], { items: ['English — Native', 'Spanish — Professional', 'French — Conversational'] }),
      section('additional', [], {
        text: 'Design team of the year 2024, recognised for rebuilding the onboarding journey and mentoring two junior designers. Available for freelance projects from March.'
      })
    ],
    photo: { src: '', zoom: 1, offsetX: 0, offsetY: 0, shape: 'circle' },
    language,
    template: 'modern-blue',
    labels: lang.labels
  };
}

/* ------------------------------------------------------------------------- */
/* Template catalogue                                                        */
/* ------------------------------------------------------------------------- */

const BASE = {
  accent: '#2563eb',
  accentSoft: '#eff6ff',
  text: '#0f172a',
  muted: '#475569',
  sidebarBg: '#0f172a',
  sidebarText: '#e2e8f0',
  fontHead: '"Segoe UI", Arial, sans-serif',
  fontBody: '"Segoe UI", Arial, sans-serif',
  header: 'left',
  photo: 'none',
  columns: 'none',
  sectionStyle: 'underline',
  entryStyle: 'dates-right',
  skillsStyle: 'chips',
  sidebarRatio: 0.32,
  compact: false,
  decor: 'none'
};

function T(id, name, category, options = {}) {
  return { ...BASE, id, name, category, ...options };
}

export const CV_TEMPLATES = [
  T('modern-blue', 'Modern Blue', 'Modern', { header: 'banner', columns: 'left', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#2563eb', accentSoft: '#eff6ff', sidebarBg: '#0f2a5c' }),
  T('modern-slate', 'Modern Slate', 'Modern', { header: 'left', columns: 'right', photo: 'rounded', sectionStyle: 'underline', skillsStyle: 'columns', accent: '#334155', accentSoft: '#f1f5f9', sidebarBg: '#1e293b', decor: 'stripe' }),
  T('modern-mint', 'Modern Mint', 'Modern', { header: 'banner', photo: 'circle', sectionStyle: 'pill', skillsStyle: 'chips', accent: '#0f766e', accentSoft: '#ccfbf1', sidebarBg: '#134e4a' }),
  T('modern-coral', 'Modern Coral', 'Modern', { header: 'centered', photo: 'circle', sectionStyle: 'smallcaps', entryStyle: 'dates-inline', accent: '#e11d48', accentSoft: '#ffe4e6' }),
  T('corporate-navy', 'Corporate Navy', 'Corporate', { header: 'left', columns: 'left', photo: 'square', sectionStyle: 'bar', accent: '#1e3a8a', accentSoft: '#dbeafe', sidebarBg: '#172554', fontHead: 'Georgia, "Times New Roman", serif' }),
  T('corporate-steel', 'Corporate Steel', 'Corporate', { header: 'left', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-right', accent: '#475569', accentSoft: '#f1f5f9', fontHead: '"Trebuchet MS", Arial, sans-serif' }),
  T('corporate-teal', 'Corporate Teal', 'Corporate', { header: 'banner', columns: 'right', photo: 'circle', sectionStyle: 'smallcaps', accent: '#0e7490', accentSoft: '#cffafe', sidebarBg: '#164e63' }),
  T('corporate-burgundy', 'Corporate Burgundy', 'Corporate', { header: 'centered', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-below', accent: '#7f1d1d', accentSoft: '#fee2e2', fontHead: 'Georgia, "Times New Roman", serif' }),
  T('executive-ivory', 'Executive Ivory', 'Executive', { header: 'left', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-right', accent: '#92400e', accentSoft: '#fef3c7', fontHead: 'Georgia, "Times New Roman", serif', compact: true }),
  T('executive-charcoal', 'Executive Charcoal', 'Executive', { header: 'minimal', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-inline', accent: '#111827', accentSoft: '#f3f4f6', fontHead: '"Palatino Linotype", Georgia, serif' }),
  T('executive-gold', 'Executive Gold', 'Executive', { header: 'left', columns: 'left', photo: 'rounded', sectionStyle: 'bar', accent: '#a16207', accentSoft: '#fef9c3', sidebarBg: '#1c1917', fontHead: 'Georgia, "Times New Roman", serif', decor: 'watermark' }),
  T('executive-forest', 'Executive Forest', 'Executive', { header: 'left', columns: 'right', photo: 'circle', sectionStyle: 'smallcaps', accent: '#166534', accentSoft: '#dcfce7', sidebarBg: '#052e16' }),
  T('minimal-white', 'Minimal White', 'Minimal', { header: 'minimal', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-inline', accent: '#0f172a', accentSoft: '#f8fafc', compact: true }),
  T('minimal-ink', 'Minimal Ink', 'Minimal', { header: 'minimal', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-right', accent: '#1e293b', accentSoft: '#f1f5f9', compact: true }),
  T('minimal-sand', 'Minimal Sand', 'Minimal', { header: 'centered', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-below', accent: '#78716c', accentSoft: '#f5f5f4', fontHead: 'Georgia, "Times New Roman", serif' }),
  T('minimal-sky', 'Minimal Sky', 'Minimal', { header: 'left', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-inline', accent: '#0369a1', accentSoft: '#e0f2fe', compact: true }),
  T('creative-violet', 'Creative Violet', 'Creative', { header: 'banner', columns: 'left', photo: 'circle', sectionStyle: 'pill', skillsStyle: 'chips', accent: '#7c3aed', accentSoft: '#ede9fe', sidebarBg: '#2e1065', decor: 'frame' }),
  T('creative-peach', 'Creative Peach', 'Creative', { header: 'banner', photo: 'rounded', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#c2410c', accentSoft: '#ffedd5', decor: 'dots' }),
  T('creative-rose', 'Creative Rose', 'Creative', { header: 'centered', photo: 'circle', sectionStyle: 'pill', entryStyle: 'dates-inline', skillsStyle: 'inline', accent: '#be123c', accentSoft: '#ffe4e6', fontHead: '"Trebuchet MS", Arial, sans-serif' }),
  T('creative-lime', 'Creative Lime', 'Creative', { header: 'left', columns: 'right', photo: 'square', sectionStyle: 'bar', skillsStyle: 'columns', accent: '#4d7c0f', accentSoft: '#ecfccb', sidebarBg: '#1a2e05' }),
  T('elegant-serif', 'Elegant Serif', 'Elegant', { header: 'centered', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-right', accent: '#1e3a8a', accentSoft: '#eff6ff', fontHead: 'Georgia, "Times New Roman", serif', fontBody: 'Georgia, "Times New Roman", serif' }),
  T('elegant-slate', 'Elegant Slate', 'Elegant', { header: 'left', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-inline', accent: '#475569', accentSoft: '#f1f5f9', fontHead: '"Palatino Linotype", Georgia, serif' }),
  T('elegant-wine', 'Elegant Wine', 'Elegant', { header: 'centered', columns: 'left', photo: 'rounded', sectionStyle: 'smallcaps', accent: '#881337', accentSoft: '#ffe4e6', sidebarBg: '#4c0519', fontHead: 'Georgia, "Times New Roman", serif', decor: 'frame' }),
  T('elegant-sage', 'Elegant Sage', 'Elegant', { header: 'minimal', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-below', accent: '#3f6212', accentSoft: '#f7fee7', fontHead: 'Georgia, "Times New Roman", serif' }),
  T('academic-oxford', 'Academic Oxford', 'Academic', { header: 'centered', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-right', accent: '#1e3a8a', accentSoft: '#eff6ff', fontHead: 'Georgia, "Times New Roman", serif', fontBody: 'Georgia, "Times New Roman", serif', compact: true }),
  T('academic-cambridge', 'Academic Cambridge', 'Academic', { header: 'left', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-inline', accent: '#0f766e', accentSoft: '#ccfbf1', fontHead: '"Palatino Linotype", Georgia, serif', fontBody: 'Georgia, "Times New Roman", serif' }),
  T('academic-modern', 'Academic Modern', 'Academic', { header: 'left', photo: 'none', sectionStyle: 'bar', entryStyle: 'dates-right', accent: '#4338ca', accentSoft: '#e0e7ff' }),
  T('academic-compact', 'Academic Compact', 'Academic', { header: 'minimal', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-inline', accent: '#334155', accentSoft: '#f8fafc', compact: true }),
  T('student-fresh', 'Student Fresh', 'Student', { header: 'banner', photo: 'circle', sectionStyle: 'pill', skillsStyle: 'chips', accent: '#0284c7', accentSoft: '#e0f2fe', decor: 'dots' }),
  T('student-bright', 'Student Bright', 'Student', { header: 'left', columns: 'left', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'columns', accent: '#ca8a04', accentSoft: '#fef9c3', sidebarBg: '#422006' }),
  T('student-simple', 'Student Simple', 'Student', { header: 'minimal', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-below', accent: '#0891b2', accentSoft: '#cffafe', compact: true }),
  T('student-grid', 'Student Grid', 'Student', { header: 'left', photo: 'rounded', sectionStyle: 'pill', skillsStyle: 'columns', accent: '#9333ea', accentSoft: '#f3e8ff' }),
  T('technical-mono', 'Technical Mono', 'Technical', { header: 'left', photo: 'none', sectionStyle: 'bar', entryStyle: 'dates-inline', skillsStyle: 'columns', accent: '#0f766e', accentSoft: '#ccfbf1', fontHead: '"Courier New", monospace', fontBody: '"Segoe UI", Arial, sans-serif' }),
  T('technical-blue', 'Technical Blue', 'Technical', { header: 'banner', columns: 'left', photo: 'square', sectionStyle: 'bar', skillsStyle: 'columns', accent: '#1d4ed8', accentSoft: '#dbeafe', sidebarBg: '#172554' }),
  T('technical-dark', 'Technical Dark', 'Technical', { header: 'left', columns: 'right', photo: 'none', sectionStyle: 'smallcaps', skillsStyle: 'bars', accent: '#38bdf8', accentSoft: '#e0f2fe', sidebarBg: '#0f172a', decor: 'dots' }),
  T('technical-clean', 'Technical Clean', 'Technical', { header: 'minimal', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-right', skillsStyle: 'inline', accent: '#475569', accentSoft: '#f1f5f9', fontHead: '"Courier New", monospace' }),
  T('ats-standard', 'ATS Standard', 'ATS', { header: 'minimal', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-right', skillsStyle: 'inline', accent: '#111827', accentSoft: '#f8fafc', compact: true }),
  T('ats-compact', 'ATS Compact', 'ATS', { header: 'minimal', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-inline', skillsStyle: 'inline', accent: '#334155', accentSoft: '#f8fafc', compact: true }),
  T('ats-serif', 'ATS Serif', 'ATS', { header: 'left', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-right', skillsStyle: 'inline', accent: '#1f2937', accentSoft: '#f9fafb', fontHead: 'Georgia, "Times New Roman", serif', fontBody: 'Georgia, "Times New Roman", serif', compact: true }),
  T('ats-structured', 'ATS Structured', 'ATS', { header: 'minimal', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-below', skillsStyle: 'columns', accent: '#0f172a', accentSoft: '#f8fafc' }),
  T('international-blue', 'International Blue', 'International', { header: 'centered', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-right', accent: '#2563eb', accentSoft: '#eff6ff', compact: true }),
  T('international-green', 'International Green', 'International', { header: 'banner', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#15803d', accentSoft: '#dcfce7' }),
  T('international-compact', 'International Compact', 'International', { header: 'left', photo: 'none', sectionStyle: 'plain', entryStyle: 'dates-inline', skillsStyle: 'inline', accent: '#334155', accentSoft: '#f8fafc', compact: true }),
  T('healthcare-calm', 'Healthcare Calm', 'Healthcare', { header: 'left', columns: 'left', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#0e7490', accentSoft: '#cffafe', sidebarBg: '#164e63' }),
  T('healthcare-clean', 'Healthcare Clean', 'Healthcare', { header: 'minimal', photo: 'none', sectionStyle: 'underline', entryStyle: 'dates-right', skillsStyle: 'inline', accent: '#0f766e', accentSoft: '#ccfbf1' }),
  T('healthcare-teal', 'Healthcare Teal', 'Healthcare', { header: 'centered', photo: 'rounded', sectionStyle: 'pill', entryStyle: 'dates-inline', accent: '#115e59', accentSoft: '#ccfbf1' }),
  T('sales-bold', 'Sales Bold', 'Sales', { header: 'banner', photo: 'circle', sectionStyle: 'pill', skillsStyle: 'chips', accent: '#b45309', accentSoft: '#fef3c7', fontHead: '"Trebuchet MS", Arial, sans-serif' }),
  T('sales-graphite', 'Sales Graphite', 'Sales', { header: 'left', columns: 'right', photo: 'square', sectionStyle: 'bar', skillsStyle: 'bars', accent: '#374151', accentSoft: '#f3f4f6', sidebarBg: '#111827' }),
  T('sales-amber', 'Sales Amber', 'Sales', { header: 'left', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-inline', accent: '#a16207', accentSoft: '#fef9c3' }),
  T('designer-bold', 'Designer Bold', 'Designer', { header: 'banner', photo: 'rounded', sectionStyle: 'pill', entryStyle: 'dates-below', skillsStyle: 'chips', accent: '#db2777', accentSoft: '#fce7f3', fontHead: '"Trebuchet MS", Arial, sans-serif' }),
  T('designer-pastel', 'Designer Pastel', 'Designer', { header: 'centered', columns: 'left', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#7c3aed', accentSoft: '#ede9fe', sidebarBg: '#3b0764' }),
  T('designer-mono', 'Designer Mono', 'Designer', { header: 'minimal', photo: 'none', sectionStyle: 'smallcaps', entryStyle: 'dates-right', skillsStyle: 'columns', accent: '#111827', accentSoft: '#f3f4f6', fontHead: '"Courier New", monospace' }),
  T('timeline-blue', 'Timeline Blue', 'Modern', { header: 'left', photo: 'none', sectionStyle: 'bar', entryStyle: 'dates-below', skillsStyle: 'chips', accent: '#2563eb', accentSoft: '#eff6ff', timeline: true, decor: 'stripe' }),
  T('timeline-green', 'Timeline Green', 'Modern', { header: 'centered', photo: 'none', sectionStyle: 'bar', entryStyle: 'dates-below', skillsStyle: 'columns', accent: '#15803d', accentSoft: '#dcfce7', timeline: true }),
  T('grid-modern', 'Grid Modern', 'Modern', { header: 'banner', photo: 'circle', sectionStyle: 'pill', skillsStyle: 'columns', accent: '#0f766e', accentSoft: '#ccfbf1', grid: true }),
  T('grid-slate', 'Grid Slate', 'Corporate', { header: 'left', photo: 'none', sectionStyle: 'smallcaps', skillsStyle: 'columns', accent: '#475569', accentSoft: '#f1f5f9', grid: true }),
  T('banner-navy', 'Banner Navy', 'Corporate', { header: 'banner', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#1e3a8a', accentSoft: '#dbeafe' }),
  T('banner-coral', 'Banner Coral', 'Creative', { header: 'banner', photo: 'rounded', sectionStyle: 'pill', skillsStyle: 'chips', accent: '#e11d48', accentSoft: '#ffe4e6' }),
  T('sidebar-mint', 'Sidebar Mint', 'Modern', { header: 'left', columns: 'left', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#0f766e', accentSoft: '#ccfbf1', sidebarBg: '#134e4a' }),
  T('sidebar-rose', 'Sidebar Rose', 'Creative', { header: 'left', columns: 'right', photo: 'circle', sectionStyle: 'smallcaps', skillsStyle: 'columns', accent: '#be123c', accentSoft: '#ffe4e6', sidebarBg: '#4c0519' }),

  /* Signature family: distinct header, heading and page-furniture combinations
   * that read as separate layouts rather than recolours. */
  T('signature-aurora', 'Signature Aurora', 'Modern', { header: 'split', sectionStyle: 'tag', skillsStyle: 'pills', accent: '#4f46e5', accentSoft: '#eef2ff', decor: 'corner' }),
  T('signature-editorial', 'Signature Editorial', 'Elegant', { header: 'editorial', sectionStyle: 'smallcaps', skillsStyle: 'dots', accent: '#111827', accentSoft: '#f3f4f6', fontHead: 'Georgia, "Times New Roman", serif', fontBody: 'Georgia, "Times New Roman", serif', decor: 'watermark', entryStyle: 'dates-inline' }),
  T('signature-monogram', 'Signature Monogram', 'Modern', { header: 'monogram', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'pills', accent: '#0e7490', accentSoft: '#cffafe', decor: 'frame' }),
  T('signature-stripe', 'Signature Stripe', 'Corporate', { header: 'left', columns: 'right', photo: 'square', sectionStyle: 'tag', skillsStyle: 'pills', accent: '#b45309', accentSoft: '#fef3c7', sidebarBg: '#1c1917', decor: 'stripe' }),
  T('signature-halo', 'Signature Halo', 'Creative', { header: 'centered', photo: 'circle', sectionStyle: 'tag', skillsStyle: 'pills', accent: '#be123c', accentSoft: '#ffe4e6', decor: 'dots', entryStyle: 'dates-inline' }),
  T('editorial-slate', 'Editorial Slate', 'Elegant', { header: 'editorial', sectionStyle: 'plain', entryStyle: 'dates-inline', skillsStyle: 'dots', accent: '#334155', accentSoft: '#f1f5f9', fontHead: 'Georgia, "Times New Roman", serif', decor: 'corner' }),
  T('editorial-ivory', 'Editorial Ivory', 'Elegant', { header: 'editorial', sectionStyle: 'smallcaps', skillsStyle: 'dots', accent: '#92400e', accentSoft: '#fef3c7', fontHead: 'Georgia, "Times New Roman", serif', decor: 'frame', compact: true }),
  T('monogram-forest', 'Monogram Forest', 'Executive', { header: 'monogram', columns: 'left', photo: 'circle', sectionStyle: 'bar', skillsStyle: 'chips', accent: '#166534', accentSoft: '#dcfce7', sidebarBg: '#052e16', decor: 'dots' }),
  T('split-navy', 'Split Navy', 'Corporate', { header: 'split', sectionStyle: 'bar', skillsStyle: 'pills', accent: '#1e3a8a', accentSoft: '#dbeafe', decor: 'corner' }),
  T('split-amber', 'Split Amber', 'Sales', { header: 'split', sectionStyle: 'tag', skillsStyle: 'pills', accent: '#b45309', accentSoft: '#fef3c7', decor: 'stripe' }),
  T('frame-plum', 'Frame Plum', 'Creative', { header: 'left', sectionStyle: 'tag', skillsStyle: 'dots', accent: '#7e22ce', accentSoft: '#f3e8ff', decor: 'frame' }),
  T('watermark-mint', 'Watermark Mint', 'Minimal', { header: 'centered', sectionStyle: 'smallcaps', skillsStyle: 'dots', accent: '#0f766e', accentSoft: '#ccfbf1', decor: 'watermark', compact: true })
];

export const TEMPLATE_CATEGORIES = ['All', ...Array.from(new Set(CV_TEMPLATES.map((template) => template.category)))];

export function getTemplate(id) {
  return CV_TEMPLATES.find((template) => template.id === id) || CV_TEMPLATES[0];
}
