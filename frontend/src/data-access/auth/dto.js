import "server-only";



export function mapToProfileDTO(profile) {
  return {
    id: profile.id,
    bio: profile.bio,
    location: profile.location,
    website: profile.website,
    avatarUrl: profile.avatarUrl,
    user: {
      id: profile.user.id,
      name: profile.user.name,
      email: profile.user.email,
      isActive: profile.user.isActive,
      role: profile.user.userRole?.name || "USER",
      mfaEnabled: profile.user.mfaEnabled,
      hasPasskeys: (profile.user.authenticators?.length || 0) > 0,
    },
  };
}

export function mapToDeviceDTO(device) {
  return {
    id: device.id,
    deviceId: device.deviceId,
    userAgent: device.userAgent,
    os: device.os,
    browser: device.browser,
    lastIp: device.lastIp,
    lastLoginAt: device.lastLoginAt,
  };
}

export function mapToActivityLogDTO(log) {
  return {
    id: log.id,
    action: log.action,
    description: log.description,
    metadata: log.metadata,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    createdAt: log.createdAt,
  };
}

export function mapToWebhookDTO(webhook) {
  return {
    id: webhook.id,
    url: webhook.url,
    events: webhook.events,
    isActive: webhook.isActive ?? true,
    createdAt: webhook.createdAt,
  };
}

export function mapToPasskeyDTO(passkey) {
  return {
    id: passkey.id,
    name: passkey.name,
    deviceType: passkey.deviceType,
    createdAt: passkey.createdAt,
    lastUsedAt: passkey.lastUsedAt,
  };
}

