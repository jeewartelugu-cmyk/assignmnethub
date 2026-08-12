const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

const replacement = `
    const colleges = await CollegeRepository.getAll();
    // Authorization checks
    if (user.role === UserRole.DBA) {
      if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId, colleges)) {
`;

content = content.replace(
  /\/\/ Authorization checks\s*if \(user\.role === UserRole\.DBA\) \{\s*if \(\(user as any\)\.adminId \!\=\= 'HEAD01' && user\.collegeId && \!isSameCollege\(order\.collegeId, user\.collegeId\)\) \{/,
  replacement.trim() + ' {\n'
);

content = content.replace(
  /if \(\!isSameCollege\(order\.collegeId, user\.collegeId\)\) \{/,
  `if (!isSameCollege(order.collegeId, user.collegeId, colleges)) {`
);

fs.writeFileSync('backend/src/services/order.service.ts', content);
console.log("Patched order.service.ts with colleges");
