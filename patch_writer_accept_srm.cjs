const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

content = content.replace(
  /if \(order\.collegeId === '1'\) \{ \/\/ SRM/g,
  `if (isSameCollege(order.collegeId, '1', await CollegeRepository.getAll())) { // SRM`
);

fs.writeFileSync('backend/src/services/order.service.ts', content);
console.log("Patched writerAccept for SRM check");
