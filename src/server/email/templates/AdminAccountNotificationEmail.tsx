import * as React from 'react';
import { Text } from '@react-email/components';
import { EmailLayout } from './EmailLayout.tsx';

export interface AdminAccountNotificationEmailProps {
  targetEmail: string;
  assignedRole: string;
  assignedByEmail: string;
  timestamp: string;
}

export function AdminAccountNotificationEmail({
  targetEmail,
  assignedRole,
  assignedByEmail,
  timestamp,
}: AdminAccountNotificationEmailProps) {
  return (
    <EmailLayout
      previewText={`Staff role update for ${targetEmail}`}
      heading="Administrative Account Notification"
    >
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        An owner-controlled staff role assignment was processed on Shroom Bros UK.
      </Text>
      <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: '#545C56' }}>
        <strong>Account:</strong> {targetEmail}
        <br />
        <strong>Assigned Role:</strong> {assignedRole}
        <br />
        <strong>Authorised By:</strong> {assignedByEmail}
        <br />
        <strong>Timestamp (UTC):</strong> {timestamp}
      </Text>
    </EmailLayout>
  );
}
