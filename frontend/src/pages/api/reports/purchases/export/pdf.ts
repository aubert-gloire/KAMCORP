import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import Purchase from '@/lib/models/Purchase';
import { getUser } from '@/lib/authHelpers';
import { generatePurchasesPDF } from '@/lib/pdfExport';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const authUser = getUser(req);
  if (!authUser) return res.status(401).json({ ok: false, error: 'No token provided. Authentication required.' });

  await connectDB();

  try {
    const { startDate, endDate } = req.query;
    const dateFilter: Record<string, Date> = {};
    if (startDate) dateFilter.$gte = new Date(startDate as string);
    if (endDate) { const end = new Date(endDate as string); end.setHours(23, 59, 59, 999); dateFilter.$lte = end; }
    const query = dateFilter.$gte || dateFilter.$lte ? { date: dateFilter } : {};

    const purchases = await Purchase.find(query).populate('productId', 'name sku').populate('purchasedBy', 'fullName').sort({ date: -1 }).lean();
    const dateRange = startDate && endDate ? `${new Date(startDate as string).toLocaleDateString()} - ${new Date(endDate as string).toLocaleDateString()}` : 'All Time';
    const buffer = await generatePurchasesPDF(purchases, dateRange);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=purchases-report-${Date.now()}.pdf`);
    res.send(buffer);
  } catch (error) {
    console.error('Export purchases PDF error:', error);
    res.status(500).json({ ok: false, error: 'Failed to export purchases report as PDF.' });
  }
}
