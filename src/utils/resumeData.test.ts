import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CV_CAPABILITIES,
  CV_EDUCATION,
  CV_EXPERIENCE,
  CV_FOCUS_LENSES,
  CV_METRICS,
  CV_SELECTED_WORK,
  CV_SKILLS,
  CV_SKILL_CATEGORIES,
  countMatchingCvEntries,
  filterCvSkills,
  getSkillProficiencyLabel,
  matchesCvFocusLens,
  matchesCvSkillTag,
} from './resumeData'

test('CV data provides complete authentic experience, education, capabilities, skills, and live projects', () => {
  assert.equal(CV_METRICS.length, 4)
  assert.equal(CV_EXPERIENCE.length, 5)
  assert.equal(CV_EDUCATION.length, 2)
  assert.equal(CV_CAPABILITIES.length, 4)
  assert.equal(CV_SELECTED_WORK.length, 4)
  assert.equal(CV_FOCUS_LENSES.length, 3)
  assert.equal(CV_SKILL_CATEGORIES.length, 5)
  assert.equal(CV_SKILLS.length, 10)

  for (const skill of CV_SKILLS) {
    assert.ok(skill.proficiency >= 80 && skill.proficiency <= 100)
    assert.ok(skill.years.length > 0)
  }

  for (const project of CV_SELECTED_WORK) {
    assert.ok(project.href.startsWith('https://'), `Expected https link for ${project.name}`)
    assert.ok(project.summary.length > 20)
  }
})

test('matchesCvFocusLens filters engineering and design domains accurately', () => {
  assert.equal(matchesCvFocusLens(['engineering'], 'all'), true)
  assert.equal(matchesCvFocusLens(['engineering'], 'engineering'), true)
  assert.equal(matchesCvFocusLens(['engineering'], 'design'), false)
  assert.equal(matchesCvFocusLens(['design', 'engineering'], 'design'), true)
  assert.equal(matchesCvFocusLens(['design'], 'engineering'), false)
})

test('filterCvSkills filters by category tag and focus lens accurately', () => {
  assert.equal(filterCvSkills(CV_SKILLS, 'all', 'all').length, 10)
  const frontendOnly = filterCvSkills(CV_SKILLS, 'frontend', 'all')
  assert.ok(frontendOnly.length === 3 && frontendOnly.every((s) => s.category === 'frontend'))

  const designUiUx = filterCvSkills(CV_SKILLS, 'uiux', 'design')
  assert.ok(designUiUx.length === 3 && designUiUx.every((s) => s.domains.includes('design')))

  const motionEng = filterCvSkills(CV_SKILLS, 'motion', 'engineering')
  assert.equal(motionEng.length, 1)
  assert.equal(motionEng[0].id, 'gsap-canvas')
})

test('getSkillProficiencyLabel and matchesCvSkillTag work cleanly', () => {
  assert.equal(getSkillProficiencyLabel(96), 'Expert')
  assert.equal(getSkillProficiencyLabel(89), 'Advanced')
  assert.equal(getSkillProficiencyLabel(75), 'Proficient')

  assert.equal(matchesCvSkillTag(['react-nextjs', 'typescript'], null), true)
  assert.equal(matchesCvSkillTag(['react-nextjs', 'typescript'], 'typescript'), true)
  assert.equal(matchesCvSkillTag(['react-nextjs', 'typescript'], 'video-post'), false)
})

test('countMatchingCvEntries returns coherent subset totals for each lens', () => {
  const all = countMatchingCvEntries('all')
  const eng = countMatchingCvEntries('engineering')
  const design = countMatchingCvEntries('design')

  assert.equal(all.experience, 5)
  assert.equal(all.capabilities, 4)
  assert.equal(all.projects, 4)

  assert.ok(eng.experience > 0 && eng.experience < all.experience)
  assert.ok(eng.capabilities > 0 && eng.capabilities < all.capabilities)
  assert.ok(design.experience > 0 && design.experience <= all.experience)
  assert.ok(design.capabilities > 0 && design.capabilities < all.capabilities)
})
