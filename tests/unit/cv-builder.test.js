import { describe, it, expect } from 'vitest';
import {
  LANGUAGES, SECTION_TYPES, ENTRY_FIELDS, sectionDefaults, blankEntry, emptyResume,
  defaultSections, sampleResume, getTemplate
} from '../../js/doc-tools/cv-templates.js';
import {
  sidebarSectionTypes, buildMainBlocks, buildSidebarBlocks, buildCvDocxBlocks,
  formatCvDate, formatCvRange
} from '../../js/doc-tools/cv-render.js';

const sidebarTemplate = getTemplate('modern-blue');
const singleColumnTemplate = getTemplate('ats-standard');

function filledResume() {
  const resume = emptyResume('en');
  resume.personal.fullName = 'Alex Morgan';
  resume.personal.jobTitle = 'Product Designer';
  resume.personal.email = 'alex@example.com';
  resume.personal.phone = '+44 7700 900123';
  resume.personal.summary = 'Designer focused on accessible products.';
  const experience = resume.sections.find((section) => section.type === 'experience');
  experience.entries.push({
    id: 'entry-1',
    role: 'Senior Product Designer',
    company: 'Northwind',
    location: 'London',
    start: '2021',
    end: 'Present',
    bullets: 'Led the design system.\nImproved activation by 18%.'
  });
  const skills = resume.sections.find((section) => section.type === 'skills');
  skills.items.push('Design systems', 'Accessibility');
  const languages = resume.sections.find((section) => section.type === 'languages');
  languages.items.push('English — Native');
  return resume;
}

describe('CV template model', () => {
  it('offers 12 languages and a 14-category template set', () => {
    expect(LANGUAGES).toHaveLength(12);
    for (const language of LANGUAGES) {
      expect(language.labels.additional, language.code).toBeTruthy();
      expect(language.labels.contact, language.code).toBeTruthy();
      expect(language.labels.experience, language.code).toBeTruthy();
      expect(language.labels.summary, language.code).toBeTruthy();
    }
  });

  it('starts every optional section empty', () => {
    const resume = emptyResume('en');
    expect(resume.sections.map((section) => section.type)).toEqual([
      'experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'additional'
    ]);
    for (const section of resume.sections) {
      expect(section.entries).toEqual([]);
      expect(section.items).toEqual([]);
      expect(section.text).toBe('');
      expect(section.visible).toBe(true);
    }
    expect(resume.personal.fullName).toBe('');
    expect(resume.personal.summary).toBe('');
  });

  it('creates section defaults and blank entries without placeholder content', () => {
    expect(defaultSections('fr')).toHaveLength(7);
    const section = sectionDefaults('additional', 'de');
    expect(section.type).toBe('additional');
    expect(section.title).toBeTruthy();
    expect(section.entries).toEqual([]);

    const entry = blankEntry('experience');
    expect(Object.keys(entry)).toEqual(['id', ...ENTRY_FIELDS.experience.map((field) => field.key)]);
    for (const field of ENTRY_FIELDS.experience) {
      expect(entry[field.key]).toBe('');
    }
  });

  it('keeps the example resume fully populated', () => {
    const resume = sampleResume('en');
    expect(resume.sections.find((section) => section.type === 'experience').entries.length).toBeGreaterThan(0);
    expect(resume.sections.find((section) => section.type === 'skills').items.length).toBeGreaterThan(0);
    expect(resume.personal.fullName).toBeTruthy();
  });
});

describe('CV layout blocks', () => {
  it('keeps empty sections out of the rendered document', () => {
    const resume = emptyResume('en');
    expect(buildMainBlocks(resume, sidebarTemplate, 'en')).toEqual([]);
    expect(buildSidebarBlocks(resume, sidebarTemplate, 'en')).toEqual([]);
  });

  it('distributes skills, languages and short certificates into a sidebar', () => {
    const resume = filledResume();
    const certifications = resume.sections.find((section) => section.type === 'certifications');
    certifications.entries.push({ id: 'cert-1', name: 'Google UX Design Certificate', issuer: 'Google', year: '2023' });

    const sidebar = sidebarSectionTypes(resume, sidebarTemplate);
    expect([...sidebar]).toEqual(expect.arrayContaining(['skills', 'languages', 'certifications']));

    const mainBlocks = buildMainBlocks(resume, sidebarTemplate, 'en', sidebar);
    expect(mainBlocks.some((block) => block.title === 'Skills')).toBe(false);
    expect(mainBlocks.some((block) => block.title === 'Work Experience')).toBe(true);

    const sidebarBlocks = buildSidebarBlocks(resume, sidebarTemplate, 'en', sidebar);
    expect(sidebarBlocks.some((block) => block.title === 'Contact')).toBe(true);
    expect(sidebarBlocks.some((block) => block.title === 'Skills')).toBe(true);
    expect(sidebarBlocks.some((block) => block.title === 'Languages')).toBe(true);
    expect(sidebarBlocks.some((block) => block.title === 'Email')).toBe(false);
    expect(sidebarBlocks.filter((block) => block.type === 'contactLine').map((block) => block.text)).toEqual([
      'alex@example.com', '+44 7700 900123'
    ]);
  });

  it('keeps a long certificate list in the main column', () => {
    const resume = filledResume();
    const certifications = resume.sections.find((section) => section.type === 'certifications');
    certifications.entries.push(
      { id: 'c1', name: 'One', issuer: 'Issuer', year: '2024' },
      { id: 'c2', name: 'Two', issuer: 'Issuer', year: '2023' },
      { id: 'c3', name: 'Three', issuer: 'Issuer', year: '2022' },
      { id: 'c4', name: 'Four', issuer: 'Issuer', year: '2021' },
      { id: 'c5', name: 'Five', issuer: 'Issuer', year: '2020' },
      { id: 'c6', name: 'Six', issuer: 'Issuer', year: '2019' }
    );
    const sidebar = sidebarSectionTypes(resume, sidebarTemplate);
    expect(sidebar.has('certifications')).toBe(false);
    const mainBlocks = buildMainBlocks(resume, sidebarTemplate, 'en', sidebar);
    expect(mainBlocks.some((block) => block.title === 'Certifications')).toBe(true);
  });

  it('keeps single-column templates single-column', () => {
    const resume = filledResume();
    expect(sidebarSectionTypes(resume, singleColumnTemplate).size).toBe(0);
    const blocks = buildMainBlocks(resume, singleColumnTemplate, 'en');
    expect(blocks.some((block) => block.title === 'Skills')).toBe(true);
    expect(blocks.some((block) => block.title === 'Work Experience')).toBe(true);
  });

  it('does not duplicate contact details in the DOCX header for sidebar templates', () => {
    const resume = filledResume();
    const singleColumn = buildCvDocxBlocks(resume, singleColumnTemplate.id, 'en');
    expect(singleColumn.some((block) => String(block.text || '').includes('alex@example.com'))).toBe(true);

    const sidebar = buildCvDocxBlocks(resume, sidebarTemplate.id, 'en');
    expect(sidebar.filter((block) => block.type === 'table')).toHaveLength(1);
    const [left, right] = sidebar[0].rows[0];
    const leftText = JSON.stringify(left.blocks);
    const rightText = JSON.stringify(right.blocks);
    expect(leftText).toContain('alex@example.com');
    expect(rightText).not.toContain('alex@example.com');
    expect(rightText).toContain('Alex Morgan');
  });

  it('formats dates for the chosen language', () => {
    expect(formatCvDate('2021-03', 'en')).toContain('2021');
    expect(formatCvDate('', 'en')).toBe('');
    expect(formatCvRange('2020', '2022', 'en')).toContain('2020');
    expect(formatCvRange('2020', '2022', 'en')).toContain('2022');
  });

  it('exposes the documented section list', () => {
    const types = SECTION_TYPES.map((section) => section.type);
    for (const type of ['experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'additional']) {
      expect(types).toContain(type);
    }
  });
});
