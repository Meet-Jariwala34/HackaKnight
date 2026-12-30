// Explainable role-specific skill coverage, not a vendor ATS prediction.
const ALIASES = {
  javascript: ['javascript','js','ecmascript'], 'react': ['react','react.js','reactjs'],
  'node.js': ['node.js','nodejs','node js'], express: ['express','express.js','expressjs'],
  'rest apis': ['rest api','rest apis','restful api','restful apis','restful'],
  postgresql: ['postgresql','postgres','psql'], sql: ['sql','postgresql','mysql','sqlite'],
  'data structures': ['data structures','data structure','dsa'],
  algorithms: ['algorithms','algorithm','dsa'], css: ['css','css3'],
  html: ['html','html5'], git: ['git','github','gitlab'], jwt: ['jwt','json web token','json web tokens'],
  testing: ['testing','unit tests','integration tests','jest','vitest','test automation'],
  'responsive design': ['responsive design','responsive ui','responsive web design'],
  java: ['java'], 'system design': ['system design'], mongodb: ['mongodb','mongo db'],
  typescript: ['typescript','ts'], 'socket.io': ['socket.io','socketio'],
  'tailwind css': ['tailwind css','tailwindcss'], python: ['python'], docker: ['docker']
};
function escape(s) { return s.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&'); }
function hasSkill(text, skill) {
  const normalized = text.normalize('NFKC').toLowerCase();
  const key = skill.trim().toLowerCase();
  return (ALIASES[key] || [key]).some(alias => new RegExp('(^|[^a-z0-9])' + escape(alias).replace(/\s+/g, '\\s+') + '(?=$|[^a-z0-9])', 'i').test(normalized));
}
function analyzeResume(text, requiredSkills) {
  const skills = [...new Map(requiredSkills.filter(s => typeof s === 'string' && s.trim()).map(s => [s.trim().toLowerCase(), s.trim()])).values()];
  if (!skills.length) throw Object.assign(new Error('This job has no required skills configured.'), { status: 422 });
  const matchedSkills = skills.filter(s => hasSkill(text, s));
  const missingSkills = skills.filter(s => !hasSkill(text, s));
  const extractedSkills = [...new Set([...matchedSkills, ...Object.keys(ALIASES).filter(s => hasSkill(text, s))])];
  const atsScore = Math.round(matchedSkills.length / skills.length * 10000) / 100;
  const suggestions = [];
  if (missingSkills.length) suggestions.push('Skills not found in the PDF: ' + missingSkills.join(', ') + '. Add them only if you genuinely have the experience, or use them as a learning plan.');
  if (!/\b(projects?|experience|employment|work history)\b/i.test(text)) suggestions.push('Use a clearly named Projects or Experience section with your strongest relevant work.');
  if (!/\b\d+(?:\.\d+)?\s*(?:%|ms|seconds?|users?|requests?|tests?|projects?)\b/i.test(text)) suggestions.push('Where you have measured results, include concrete metrics and describe how you measured them.');
  suggestions.push('Use evidence-based bullets that connect your actual skills to the selected role. Avoid keyword stuffing.');
  return { atsScore, matchedSkills, missingSkills, extractedSkills, suggestions };
}
module.exports = { analyzeResume, hasSkill };
