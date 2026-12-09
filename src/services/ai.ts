import { Donation, DonationRequest, AnalyticsData } from '../types';

// 1. Smart Category Prediction
export function predictCategory(title: string, description: string): string {
  const text = `${title} ${description}`.toLowerCase();

  const rules = [
    {
      category: 'Food',
      keywords: [
        'food', 'bread', 'cookie', 'croissant', 'soup', 'canned', 'meal', 'fruit',
        'banana', 'apple', 'vegetable', 'snack', 'grocery', 'bake', 'egg', 'milk',
        'cheese', 'rice', 'eat', 'pasta', 'juice', 'bakery', 'roti', 'dal', 'biryani',
      ],
    },
    {
      category: 'Clothes',
      keywords: [
        'coat', 'jacket', 'sweater', 'shirt', 'pants', 'jeans', 'shoe', 'boot',
        'glove', 'socks', 'dress', 'wear', 'cloth', 'outfit', 'hoodie', 'saree', 'kurta',
      ],
    },
    {
      category: 'Books',
      keywords: [
        'book', 'novel', 'textbook', 'dictionary', 'read', 'paperback', 'hardcover',
        'literature', 'fiction', 'encyclopedia', 'storybook', 'notebook', 'study',
      ],
    },
    {
      category: 'Medicines',
      keywords: [
        'medicine', 'pill', 'tablet', 'vitamin', 'supplement', 'capsule', 'syrup',
        'bandage', 'first aid', 'ointment', 'prescription', 'thermometer',
      ],
    },
    {
      category: 'Electronics',
      keywords: [
        'laptop', 'phone', 'charger', 'mouse', 'keyboard', 'monitor', 'wire',
        'cable', 'battery', 'device', 'headphone', 'screen', 'router', 'speaker',
      ],
    },
    {
      category: 'Furniture',
      keywords: [
        'chair', 'table', 'desk', 'sofa', 'couch', 'bed', 'mattress', 'drawer',
        'cabinet', 'stool', 'wardrobe', 'bookshelf',
      ],
    },
  ];

  for (const rule of rules) {
    if (rule.keywords.some((keyword) => text.includes(keyword))) {
      return rule.category;
    }
  }

  return 'Other';
}

// 2. Donation Recommendation Engine (100% real Firestore data)
export function getRecommendations(
  userId: string,
  donations: Donation[],
  userRequests: DonationRequest[],
  savedDonationIds: string[],
  searchHistory: string[] = []
): Donation[] {
  const available = donations.filter((d) => d.status === 'available' && d.donorId !== userId);
  if (available.length === 0) return [];

  const userRequestCat = userRequests
    .filter((r) => r.receiverId === userId)
    .map((r) => donations.find((d) => d.id === r.donationId)?.category)
    .filter(Boolean) as string[];

  const userSavedCat = savedDonationIds
    .map((id) => donations.find((d) => d.id === id)?.category)
    .filter(Boolean) as string[];

  const preferredCategories = new Set([...userRequestCat, ...userSavedCat]);
  const loweredSearchTerms = searchHistory.map((q) => q.toLowerCase());

  const scored = available.map((d) => {
    let score = 0;
    if (preferredCategories.has(d.category)) score += 40;
    if (savedDonationIds.includes(d.id)) score += 15;
    if (d.verified) score += 10;

    const hay = `${d.title} ${d.description} ${d.category}`.toLowerCase();
    for (const term of loweredSearchTerms) {
      if (hay.includes(term)) {
        score += 25;
        break;
      }
    }

    const ageHours = (Date.now() - new Date(d.createdAt).getTime()) / 3600000;
    if (ageHours < 24) score += 10;

    return { donation: d, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((s) => s.donation);
}

// 3. Resource Matching Engine (100% real Firestore data)
export function getResourceMatches(
  receiverId: string,
  donations: Donation[],
  userRequests: DonationRequest[]
): { donation: Donation; matchPercentage: number; reason: string }[] {
  const availableDonations = donations.filter(
    (d) => d.status === 'available' && d.donorId !== receiverId
  );
  if (availableDonations.length === 0) return [];

  const myRequests = userRequests.filter((r) => r.receiverId === receiverId);

  const categoryCounts: { [cat: string]: number } = {};
  myRequests.forEach((r) => {
    const donation = donations.find((d) => d.id === r.donationId);
    if (donation) {
      categoryCounts[donation.category] = (categoryCounts[donation.category] || 0) + 1;
    }
  });

  let topCategory = '';
  let maxCount = 0;
  Object.entries(categoryCounts).forEach(([cat, count]) => {
    if (count > maxCount) {
      maxCount = count;
      topCategory = cat;
    }
  });

  return availableDonations
    .map((donation) => {
      let matchPercentage = 55;
      const reasons: string[] = [];

      if (topCategory && donation.category === topCategory) {
        matchPercentage += 28;
        reasons.push(`Matches your interest in ${donation.category}`);
      } else {
        reasons.push(`Available in ${donation.category}`);
      }

      if (donation.verified) {
        matchPercentage += 7;
        reasons.push('NGO verified');
      }

      const creationTime = new Date(donation.createdAt).getTime();
      const timeDiffHours = (Date.now() - creationTime) / 3600000;
      if (timeDiffHours < 6) {
        matchPercentage += 10;
        reasons.push('Recently listed');
      }

      if (donation.expiryDate) {
        const expiryTime = new Date(donation.expiryDate).getTime();
        const timeToExpiry = (expiryTime - Date.now()) / 3600000;
        if (timeToExpiry > 0 && timeToExpiry < 48) {
          matchPercentage += 5;
          reasons.push('Urgent pickup');
        }
      }

      return {
        donation,
        matchPercentage: Math.min(matchPercentage, 99),
        reason: reasons.join(' • '),
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 3);
}

// 4. Real Firestore Analytics Compiler (Zero fake baseline numbers)
export function getAIInsights(
  donations: Donation[],
  requests: DonationRequest[],
  usersCount = 0
): AnalyticsData {
  const categoriesBreakdown: { [category: string]: number } = {};
  const monthCounts: { [month: string]: number } = {};

  donations.forEach((d) => {
    const cat = d.category || 'Other';
    categoriesBreakdown[cat] = (categoriesBreakdown[cat] || 0) + 1;

    const dt = new Date(d.createdAt);
    if (!Number.isNaN(dt.getTime())) {
      const monthLabel = dt.toLocaleString('en-IN', { month: 'short' });
      monthCounts[monthLabel] = (monthCounts[monthLabel] || 0) + 1;
    }
  });

  const completedRequests = requests.filter((r) => r.status === 'completed');

  return {
    totalUsers: usersCount,
    totalDonations: donations.length,
    totalRequests: requests.length,
    mealsSaved: donations.filter((d) => d.category === 'Food' && d.status === 'completed').length * 4,
    co2Offset: completedRequests.length * 7.5,
    categoriesBreakdown,
    monthlyDonations: Object.entries(monthCounts).map(([month, count]) => ({ month, count })),
  };
}
