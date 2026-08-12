const fs = require('fs');
let content = fs.readFileSync('frontend/src/features/dba/AdminDashboard.tsx', 'utf8');

const selectRegex = /<select \s*className=\{`badge border-none outline-none appearance-none cursor-pointer \$\{o\.status === OrderStatus\.COMPLETED \? 'badge-success' : 'badge-warning'\}`\}\s*value=\{o\.status\}\s*onChange=\{\(e\) => updateOrderStatus\(o\.id, e\.target\.value as OrderStatus\)\}\s*>\s*\{\(\(\) => \{[\s\S]*?\}\)\(\)\}\s*<\/select>/;

const newSelect = `
                              <select 
                                className={\`badge border-none outline-none appearance-none cursor-pointer \${o.status === OrderStatus.COMPLETED ? 'badge-success' : 'badge-warning'}\`}
                                value={o.status}
                                onChange={(e) => {
                                  const newStatus = e.target.value as OrderStatus;
                                  if (newStatus === OrderStatus.CANCELLED) {
                                    const reason = prompt("Enter a reason for cancellation (mandatory):");
                                    if (reason && reason.trim().length > 0) {
                                      updateOrderStatus(o.id, newStatus, { remarks: reason.trim() } as any);
                                    } else if (reason !== null) {
                                      alert("Cancellation reason is mandatory.");
                                    }
                                  } else {
                                    updateOrderStatus(o.id, newStatus);
                                  }
                                }}
                              >
                                {(() => {
                                  const allowedStatuses = [
                                    OrderStatus.PENDING_PAYMENT,
                                    OrderStatus.ORDER_ACCEPTED,
                                    OrderStatus.IN_PROGRESS,
                                    OrderStatus.COMPLETED,
                                    OrderStatus.DELIVERED,
                                    OrderStatus.CANCELLED
                                  ];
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
                              </select>
`;

if (content.match(selectRegex)) {
  content = content.replace(selectRegex, newSelect.trim());
  fs.writeFileSync('frontend/src/features/dba/AdminDashboard.tsx', content);
  console.log('Patched AdminDashboard.tsx');
} else {
  console.log('Regex did not match.');
}
