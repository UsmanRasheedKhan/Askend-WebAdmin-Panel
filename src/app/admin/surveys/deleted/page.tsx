'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { usePlatformSettings } from '@/hooks/useQueries';

export default function DeletedSurveysPage() {
  const { data: settings } = usePlatformSettings();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Deleted Surveys</h1>
          <p className="text-muted-foreground">View surveys that have been permanently deleted.</p>
        </div>

        {/* Empty State */}
        <Card>
          <CardHeader>
            <CardTitle>Deleted Surveys</CardTitle>
            <CardDescription>No deleted surveys archive available</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="py-12 text-center text-muted-foreground">
              <p className="mb-4">
                Permanently deleted surveys are not archived in the current system. 
                To preserve important survey data, consider using the "Suspend Survey" feature instead, 
                which takes surveys offline without permanent deletion.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
