const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

const regex = /return OrderRepository\.update\(id, \{\s*\.\.\.updatePayload,\s*timeline: \[\.\.\.\(order\.timeline \|\| \[\]\), timelineEntry\]\s*\}\);/;

const replacement = `if (newStatus === OrderStatus.CANCELLED) {
      await NotificationService.createNotification({
        title: \`Order Cancelled: \${order.id}\`,
        message: \`Your order has been cancelled. Reason: \${remarks || 'Not provided'}\`,
        targetUserId: order.userId,
        type: 'order'
      });
    }

    return OrderRepository.update(id, {
      ...updatePayload,
      timeline: [...(order.timeline || []), timelineEntry]
    });`;

if (content.match(regex)) {
  content = content.replace(regex, replacement);
  fs.writeFileSync('backend/src/services/order.service.ts', content);
  console.log("Patched updateStatus with Cancel notification");
} else {
  console.log("Regex not found");
}
