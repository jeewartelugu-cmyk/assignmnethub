const fs = require('fs');
let content = fs.readFileSync('frontend/src/features/dba/AdminDashboard.tsx', 'utf8');

const replacement = `
                                {(() => {
                                  let allowedStatuses = [
                                    OrderStatus.PENDING_PAYMENT,
                                    OrderStatus.ORDER_ACCEPTED,
                                    OrderStatus.IN_PROGRESS,
                                    OrderStatus.COMPLETED,
                                    OrderStatus.DELIVERED,
                                    OrderStatus.CANCELLED
                                  ];
                                  
                                  if (!allowedStatuses.includes(o.status as OrderStatus)) {
                                    allowedStatuses = [o.status as OrderStatus, ...allowedStatuses];
                                  }

                                  const flow = [
                                    OrderStatus.PENDING_PAYMENT,
                                    OrderStatus.ORDER_ACCEPTED,
                                    OrderStatus.IN_PROGRESS,
                                    OrderStatus.COMPLETED,
                                    OrderStatus.DELIVERED
                                  ];
                                  const currentIndex = flow.indexOf(o.status as OrderStatus);
                                  return allowedStatuses.map(s => {
                                    let disabled = false;
                                    const sIndex = flow.indexOf(s as OrderStatus);
                                    
                                    if (currentIndex !== -1 && sIndex !== -1 && sIndex < currentIndex) {
                                      disabled = true; 
                                    }
                                    
                                    if ((o.status === OrderStatus.CANCELLED || o.status === OrderStatus.REJECTED) && s !== o.status) {
                                      disabled = true;
                                    }
                                    
                                    let displayName = (s ?? "").replace(/_/g, ' ');
                                    if (s === OrderStatus.PENDING_PAYMENT) displayName = 'Pending Payment';
                                    if (s === OrderStatus.ORDER_ACCEPTED) displayName = 'Payment Verified';
                                    if (s === OrderStatus.IN_PROGRESS) displayName = 'Work In Progress';
                                    if (s === OrderStatus.COMPLETED) displayName = 'Completed';
                                    if (s === OrderStatus.DELIVERED) displayName = 'Delivered';
                                    if (s === OrderStatus.CANCELLED) displayName = 'Canceled';

                                    return <option key={s} value={s} disabled={disabled}>{displayName}</option>;
                                  });
                                })()}
`;

const regex = /\{\(\(\) => \{[\s\S]*?const allowedStatuses = \[[\s\S]*?OrderStatus\.CANCELLED[\s\S]*?\];[\s\S]*?const flow = \[[\s\S]*?\];[\s\S]*?return allowedStatuses\.map\(s => \{[\s\S]*?return <option key=\{s\} value=\{s\} disabled=\{disabled\}>\{displayName\}<\/option>;\s*\}\);\s*\}\)\(\)\}/;

if (content.match(regex)) {
  content = content.replace(regex, replacement.trim());
  fs.writeFileSync('frontend/src/features/dba/AdminDashboard.tsx', content);
  console.log('Patched AdminDashboard.tsx successfully');
} else {
  console.log('Could not find dropdown block to replace');
}
