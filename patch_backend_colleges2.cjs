const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

content = content.replace(
  /if \(\(user as any\)\.adminId !== 'HEAD01' && user\.collegeId && !isSameCollege\(order\.collegeId, user\.collegeId\)\) \{/g,
  `if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId, await CollegeRepository.getAll())) {`
);

fs.writeFileSync('backend/src/services/order.service.ts', content);
console.log("Patched order.service.ts with colleges part 2");
