import { hasValidMinecraftApiKey } from './auth.js';

export default function handler(
  req: any,
  res: any
) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }

  const apiKey = req.headers['x-api-key'];
  const expectedKey = process.env.MINECRAFT_API_KEY;

  if (!expectedKey) {
    return res.status(500).json({
      success: false,
      message: 'Minecraft API key is not configured.',
    });
  }

  if (!hasValidMinecraftApiKey(apiKey, expectedKey)) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized.',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Minecraft API authentication successful!',
  });
}