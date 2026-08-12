const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

content = content.replace(
  /if \(order\.collegeId !== user\.collegeId\) throw new Error\("Cannot accept orders from other colleges"\);/,
  `if (!isSameCollege(order.collegeId, user.collegeId, await CollegeRepository.getAll())) throw new Error("Cannot accept orders from other colleges");`
);

fs.writeFileSync('backend/src/services/order.service.ts', content);
console.log("Patched writerAccept");
