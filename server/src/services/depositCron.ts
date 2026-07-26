import axios from 'axios';
import { prisma } from '../db';
const ADMIN_API_KEY = process.env.ADMIN_API_KEY;
const XANAX_PRICE = 850000;

export const startDepositPolling = () => {
  if (!ADMIN_API_KEY) {
    console.warn('⚠️ ADMIN_API_KEY not found in .env - Deposit polling is DISABLED.');
    return;
  }

  console.log('✅ Deposit polling started (checking every 60s)');
  
  setInterval(checkDeposits, 60000);
  checkDeposits();
};

const checkDeposits = async () => {
  try {
    const res = await axios.get(`https://api.torn.com/user/?selections=events&key=${ADMIN_API_KEY}`);
    
    if (res.data.error) {
      console.error('Error fetching Torn events:', res.data.error);
      return;
    }

    const events = res.data.events;
    if (!events) return;

    for (const eventId in events) {
      const event = events[eventId];
      const eventText = event.event;
      const timestamp = new Date(event.timestamp * 1000);
      
      const existingTx = await prisma.transaction.findUnique({
        where: { txId: eventId }
      });

      if (existingTx) continue;

      const parts = eventText.split(/with the message:/i);
      if (parts.length < 2) continue;
      
      const itemPart = parts[0];
      const messagePart = parts.slice(1).join('with the message:');

      const itemMatch = itemPart.match(/^You were sent\s+(.*?)\s+from\s+/i);
      if (!itemMatch) continue;

      const sentItem = itemMatch[1].trim();

      const memoMatch = messagePart.match(/\b([A-Z0-9]{8})\b/i);
      
      if (memoMatch) {
        const memoCode = memoMatch[1].toUpperCase();
        
        const user = await prisma.user.findUnique({
          where: { memoCode }
        });

        if (!user) continue;

        let depositAmount = 0;
        let xanaxCount = 0;

        const multiXanaxMatch = sentItem.match(/^([\d,]+)x\s+Xanax$/i);
        if (multiXanaxMatch) {
          xanaxCount = parseInt(multiXanaxMatch[1].replace(/,/g, ''), 10);
        } else if (/^(?:1x|a)?\s*Xanax$/i.test(sentItem)) {
          xanaxCount = 1;
        }
        
        depositAmount = xanaxCount * XANAX_PRICE;

        if (depositAmount > 0) {
          await prisma.$transaction(async (tx) => {
            await tx.transaction.create({
              data: {
                userId: user.id,
                amount: depositAmount,
                xanaxCount: xanaxCount > 0 ? xanaxCount : null,
                type: 'DEPOSIT',
                status: 'COMPLETED',
                txId: eventId,
              }
            });

            await tx.user.update({
              where: { id: user.id },
              data: { balance: { increment: depositAmount } }
            });
            
            await tx.notification.create({
              data: {
                userId: user.id,
                title: 'Deposit Successful',
                message: `Your deposit of $${depositAmount.toLocaleString()} has been successfully credited to your account.`,
                type: 'SUCCESS'
              }
            });
          });

          console.log(`✅ Processed deposit for ${user.username}: $${depositAmount} (Event: ${eventId})`);
        }
      }
    }
  } catch (error) {
    console.error('Failed to poll deposits:', error);
  }
};
