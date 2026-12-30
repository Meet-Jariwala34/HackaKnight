const db = require('../config/db');
const { extractPdf } = require('../services/pdf');
const { analyzeResume } = require('../services/ats');

const columns = 'a.id, a.job_id, a.ats_score, a.matched_skills, a.missing_skills, a.improvement_suggestions, a.created_at, j.rols, j.company_name, j.is_demo';
const from = ' FROM resume_analyses a JOIN candidates c ON c.id = a.candidate_id JOIN job_table j ON j.job_id = a.job_id ';
const validId = id => typeof id === 'string' && /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2147483647;
function serialize(row) {
  return { id: String(row.id), jobId: row.job_id, targetRole: row.rols, company: row.company_name, isDemo: row.is_demo,
    atsScore: Number(row.ats_score), matchedSkills: row.matched_skills, missingSkills: row.missing_skills,
    suggestions: row.improvement_suggestions, createdAt: row.created_at };
}
exports.uploadResume = async (req, res) => {
  let client;
  try {
    if (!req.file) return res.status(400).json({ error: 'Upload a PDF resume.' });
    const targetJobId = req.body.targetJobId;
    if (!validId(targetJobId)) return res.status(400).json({ error: 'Select a valid target role.' });
    const { rows: [job] } = await db.query('SELECT job_id, rols, company_name, required_skills, is_demo FROM job_table WHERE job_id = $1', [targetJobId]);
    if (!job) return res.status(404).json({ error: 'Target role not found.' });
    const text = await extractPdf(req.file.buffer);
    const result = analyzeResume(text, job.required_skills);
    client = await db.pool.connect();
    await client.query('BEGIN');
    const { rows: [candidate] } = await client.query(
      'INSERT INTO candidates (name,email,parsed_skills) VALUES ($1,$2,$3) ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, parsed_skills = EXCLUDED.parsed_skills RETURNING id',
      [req.user.user_name, req.user.email, JSON.stringify(result.extractedSkills)]);
    const { rows: [analysis] } = await client.query(
      'INSERT INTO resume_analyses (candidate_id,job_id,ats_score,matched_skills,missing_skills,improvement_suggestions) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,job_id,ats_score,matched_skills,missing_skills,improvement_suggestions,created_at',
      [candidate.id, targetJobId, result.atsScore, JSON.stringify(result.matchedSkills), JSON.stringify(result.missingSkills), JSON.stringify(result.suggestions)]);
    await client.query('COMMIT');
    return res.status(201).json({ data: serialize({ ...analysis, ...job, id: analysis.id }) });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if ([400,413,415,422,429].includes(error.status)) return res.status(error.status).json({ error: error.message });
    console.error('Resume analysis failed:', error.code || 'unknown');
    return res.status(503).json({ error: 'Resume analysis could not be saved. Please retry.' });
  } finally { client?.release(); }
};
exports.history = async (req, res) => {
  try {
    const { rows } = await db.query('SELECT ' + columns + from + 'WHERE c.email = $1 ORDER BY a.created_at DESC, a.id DESC LIMIT 25', [req.user.email]);
    return res.set('Cache-Control','no-store').json({ data: rows.map(serialize) });
  } catch { return res.status(503).json({ error: 'Analysis history is unavailable.' }); }
};
