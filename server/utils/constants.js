const CATEGORIES = [
  'Electronics',
  'Books & Media',
  'Clothing & Accessories',
  'Home & Furniture',
  'Sports & Outdoors',
  'Art & Collectibles',
  'Musical Instruments',
  'Tools & Equipment',
  'Design & Creative Services',
  'Tech & Development Services',
  'Tutoring & Education',
  'Health & Wellness',
  'Home Repair & Services',
  'Other',
];

const LISTING_CONDITIONS = [
  'new',
  'like_new',
  'good',
  'fair',
  'not_applicable',
];

const LISTING_TYPES = ['product', 'service'];

const BARTER_REQUEST_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'cancelled',
  'completed',
];

const TRADE_STATUSES = ['in_progress', 'completed', 'cancelled'];

const REPORT_REASONS = [
  'spam',
  'fraud_or_scam',
  'inappropriate_content',
  'misleading_listing',
  'harassment',
  'prohibited_item',
  'other',
];

module.exports = {
  CATEGORIES,
  LISTING_CONDITIONS,
  LISTING_TYPES,
  BARTER_REQUEST_STATUSES,
  TRADE_STATUSES,
  REPORT_REASONS,
};
