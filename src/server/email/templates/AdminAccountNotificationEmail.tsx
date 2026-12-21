import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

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
      badge="Admin Copy · Staff RBAC"
      heading="Administrative Account Notification"
      subheading={`Role update for ${targetEmail}`}
      audience="admin"
    >
      <Text style={EMAIL_STYLES.paragraph}>
        An owner-controlled staff role assignment was processed on Shroom Bros UK.
      </Text>
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Account Update</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Account:</strong> {targetEmail}
          <br />
          <strong>Assigned Role:</strong> {assignedRole}
          <br />
          <strong>Authorised By:</strong> {assignedByEmail}
          <br />
          <strong>Timestamp (UTC):</strong> {timestamp}
        </Text>
      </Section>
      <Section style={{ marginTop: '14px' }}>
        <Button href={`${EMAIL_BRAND.siteUrl}/admin/staff`} style={EMAIL_STYLES.primaryButton}>
          Open Staff Directory
        </Button>
      </Section>
    </EmailLayout>
  );
}
