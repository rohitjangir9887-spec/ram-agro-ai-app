import mongoose from 'mongoose';

const scanReportSchema = new mongoose.Schema(
  {
    crop: { type: String, default: 'फ़सल' },
    category: { type: String, enum: ['disease', 'plant', 'auto', 'pest', 'nutrient', 'weed'], default: 'disease' },
    diseaseName: { type: String, required: true },
    diseaseNameEn: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    severity: { type: String, enum: ['low', 'moderate', 'high', 'treated', 'unknown'], default: 'moderate' },
    confidence: { type: Number, default: 91 },
    chemical: {
      name: String,
      type: String,
      amount: String,
      perUnit: String,
      timing: String,
      repeat: String,
    },
    organic: {
      name: String,
      type: String,
      amount: String,
      perUnit: String,
      timing: String,
      repeat: String,
    },
    tips: [{ type: String }],
    imageUrl: { type: String, default: '' },
    location: { type: String, default: 'सीकर / जयपुर, राजस्थान' },
    source: { type: String, default: 'local' },
  },
  { timestamps: true }
);

const communityReplySchema = new mongoose.Schema(
  {
    author: { type: String, default: 'किसान साथी' },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const communityPostSchema = new mongoose.Schema(
  {
    author: { type: String, default: 'रोहित जांगिड़' },
    village: { type: String, default: 'सीकर, राजस्थान' },
    crop: { type: String, default: 'गेहूँ' },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    likes: { type: Number, default: 0 },
    replies: [communityReplySchema],
    imageUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

const fertilizerTokenSchema = new mongoose.Schema(
  {
    tokenCode: { type: String, required: true, unique: true },
    farmerName: { type: String, default: 'रोहित' },
    crop: { type: String, required: true },
    landArea: { type: Number, required: true },
    unit: { type: String, default: 'बीघा' },
    fertilizerName: { type: String, required: true },
    bags: { type: Number, required: true },
    dealerName: { type: String, required: true },
    dealerAddress: { type: String, default: '' },
    status: { type: String, default: 'सक्रिय' },
  },
  { timestamps: true }
);

const savedFieldSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    crop: { type: String, default: 'गेहूँ' },
    areaSqm: { type: Number, required: true },
    areaAcre: { type: Number, required: true },
    areaBigha: { type: Number, required: true },
    areaHectare: { type: Number, required: true },
    points: [{ lat: Number, lng: Number }],
  },
  { timestamps: true }
);

const chatMessageSchema = new mongoose.Schema(
  {
    sessionId: { type: String, default: 'default', index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    model: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ScanReport = mongoose.model('ScanReport', scanReportSchema);
export const CommunityPost = mongoose.model('CommunityPost', communityPostSchema);
export const FertilizerToken = mongoose.model('FertilizerToken', fertilizerTokenSchema);
export const SavedField = mongoose.model('SavedField', savedFieldSchema);
export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
