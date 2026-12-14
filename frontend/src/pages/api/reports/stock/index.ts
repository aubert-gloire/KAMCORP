import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import Product from '@/lib/models/Product';
import { getUser } from '@/lib/authHelpers';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const authUser = getUser(req);
  if (!authUser) return res.status(401).json({ ok: false, error: 'No token provided. Authentication required.' });

  await connectDB();

  try {
    const rawProducts = await Product.find({}).sort({ stockQuantity: 1 });

    const allProducts = rawProducts.map((p: any) => ({
      id: p._id.toString(),
      name: p.name,
      sku: p.sku,
      category: p.category || 'Uncategorized',
      stockQuantity: p.stockQuantity,
      costPriceTZS: p.costPriceTZS || 0,
      unitPriceTZS: p.unitPriceTZS || 0,
      reorderLevel: p.reorderLevel || 5,
      isLowStock: p.stockQuantity <= (p.reorderLevel || 5),
      stockValue: p.stockQuantity * (p.costPriceTZS || 0),
    }));

    const totalProducts = allProducts.length;
    const totalStockValue = allProducts.reduce((sum, p) => sum + p.stockValue, 0);
    const totalRetailValue = allProducts.reduce((sum, p) => sum + p.stockQuantity * p.unitPriceTZS, 0);
    const lowStockCount = allProducts.filter(p => p.isLowStock).length;
    const outOfStockCount = allProducts.filter(p => p.stockQuantity === 0).length;

    const categoryMap: Record<string, any> = {};
    for (const p of allProducts) {
      if (!categoryMap[p.category]) categoryMap[p.category] = { category: p.category, count: 0, stockValue: 0, retailValue: 0, totalQuantity: 0 };
      categoryMap[p.category].count += 1;
      categoryMap[p.category].stockValue += p.stockValue;
      categoryMap[p.category].retailValue += p.stockQuantity * p.unitPriceTZS;
      categoryMap[p.category].totalQuantity += p.stockQuantity;
    }

    res.json({
      ok: true,
      data: {
        totals: { totalProducts, totalStockValue, totalRetailValue, potentialProfit: totalRetailValue - totalStockValue, lowStockCount, outOfStockCount },
        allProducts,
        lowStockItems: allProducts.filter(p => p.isLowStock),
        categoryBreakdown: Object.values(categoryMap),
      },
    });
  } catch (error) {
    console.error('Get stock report error:', error);
    res.status(500).json({ ok: false, error: 'Failed to generate stock report.' });
  }
}
