const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeResume, hasSkill } = require('../services/ats');
const { extractPdf } = require('../services/pdf');

function syntheticPdf(text) {
  const stream = 'BT /F1 12 Tf 50 700 Td (' + text.replace(/[()\\]/g, '\\$&') + ') Tj ET';
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'];
  let pdf='%PDF-1.4\n';const offsets=[0];
  for (let i=0;i<objs.length;i++) { offsets.push(Buffer.byteLength(pdf)); pdf+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n'; }
  const xref=Buffer.byteLength(pdf);
  pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return Buffer.from(pdf);
}
test('actual PDF extraction and role-specific coverage', async () => {
  const text=await extractPdf(syntheticPdf('Projects: JavaScript React.js Node.js Express REST APIs PostgreSQL'));
  const result=analyzeResume(text,['React','Node.js','Java','PostgreSQL']);
  assert.equal(result.atsScore,75); assert.deepEqual(result.missingSkills,['Java']);
});
test('skill mentions use aliases and word boundaries', () => {
  assert.equal(hasSkill('JavaScript developer','Java'),false);
  assert.equal(hasSkill('ReactJS and NodeJS','React'),true);
  assert.equal(hasSkill('C++ and C#','C++'),true);
  assert.equal(hasSkill('nodejs','Node.js'),true);
});
test('zero coverage is valid; duplicate required skills counted once', () => {
  assert.equal(analyzeResume('Unrelated skills',['Java','java','React']).atsScore,0);
  assert.throws(()=>analyzeResume('Some text',[]));
});
test('invalid, corrupt and empty PDFs rejected', async () => {
  await assert.rejects(extractPdf(Buffer.from('not PDF')), {status:415});
  await assert.rejects(extractPdf(Buffer.from('%PDF- broken')), {status:422});
  await assert.rejects(extractPdf(syntheticPdf('')), {status:422});
});
test('oversized PDFs rejected before worker starts', async () => {
 const buffer=Buffer.alloc(5*1024*1024+1);buffer.write('%PDF-');
 await assert.rejects(extractPdf(buffer), {status:413});
});
