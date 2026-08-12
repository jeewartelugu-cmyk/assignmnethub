const fs = require('fs');
let content = fs.readFileSync('frontend/src/features/dba/AdminDashboard.tsx', 'utf8');

const targetStr = `{Object.values(OrderStatus).map(s => <option key={s} value={s}>{(s ?? "").replace(/_/g, ' ')}</option>)}`;

const replaceStr = `{(() => {
                                  const flow = [
                                    OrderStatus.DRAFT, OrderStatus.PENDING, OrderStatus.PENDING_PAYMENT, 
                                    OrderStatus.ORDER_ACCEPTED, OrderStatus.WRITER_ASSIGNED, OrderStatus.IN_PROGRESS, 
                                    OrderStatus.COMPLETED, OrderStatus.DELIVERED
                                  ];
                                  const currentIndex = flow.indexOf(o.status as OrderStatus);
                                  return Object.values(OrderStatus).map(s => {
                                    const sIndex = flow.indexOf(s as OrderStatus);
                                    let disabled = false;
                                    if (currentIndex !== -1 && sIndex !== -1 && sIndex < currentIndex) disabled = true;
                                    if ((o.status === OrderStatus.CANCELLED || o.status === OrderStatus.REJECTED) && s !== o.status) disabled = true;
                                    return <option key={s} value={s} disabled={disabled}>{(s ?? "").replace(/_/g, ' ')}</option>;
                                  });
                                })()}`;

content = content.replace(targetStr, replaceStr);
fs.writeFileSync('frontend/src/features/dba/AdminDashboard.tsx', content);
