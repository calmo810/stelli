import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import FounderShell, { RoomHead, RoomTabs, VIEWS } from '@/components/admin/FounderShell';
import FounderToday, { NeedsList } from '@/components/admin/FounderToday';
import FounderShoots from '@/components/admin/FounderShoots';
import FounderCreators from '@/components/admin/FounderCreators';
import { PayCreatorPanel, OneOffChargePanel } from '@/components/admin/FounderPayments';
import AdminApplications from '@/components/admin/AdminApplications';
import AdminFaqQuestions from '@/components/admin/AdminFaqQuestions';
import FounderQueueList from '@/components/admin/FounderQueueList';
import AdminActivity from '@/components/admin/AdminActivity';
import DataFixCard from '@/components/admin/DataFixCard';
import useCurrentUser from '@/hooks/useCurrentUser';
import { founderQueue } from '@/lib/founderQueue';
import { STAGES, feesEarned, heldForClients, needsYou, stageCounts, upcomingShoots, weeklyFees } from '@/lib/founderToday';

/**
 * The founder dashboard. Six rooms on one address: Today, Needs you, Shoots,
 * Creators, Money and Log. The open room lives in the address bar
 * (/admin?view=creators&tab=applications), so back, refresh and links all work.
 */
export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const [params] = useSearchParams();
  const view = VIEWS.some((item) => item.view === params.get('view')) ? params.get('view') : 'today';
  const tab = params.get('tab') || '';
  const stage = STAGES.some((item) => item.key === params.get('stage')) ? params.get('stage') : '';

  const { data: lensmen = [], isLoading: loadingLensmen, isError: lensmenError } = useQuery({
    queryKey: ['admin-lensmen'],
    queryFn: () => base44.entities.Lensman.list('-created_date'),
  });

  const { data: creatorContacts = [], isLoading: loadingContacts, isError: contactsError } = useQuery({
    queryKey: ['admin-creator-contacts'],
    queryFn: () => base44.entities.CreatorContact.list('-created_date', 500),
  });

  const { data: bookings = [], isLoading: loadingBookings, isError: bookingsError } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => base44.entities.Booking.list('-created_date'),
  });

  // Unmatched payments, one record each: a booking can have several, and the
  // queue gives each its own refund button.
  const { data: strays = null } = useQuery({
    queryKey: ['admin-stray-payments'],
    queryFn: () => base44.entities.StrayPayment.list('-received_at', 500).catch(() => null),
  });

  // Approve / reject goes through the server, which checks the admin role,
  // emails the creator once and writes the decision to the activity log.
  const reviewApplication = useMutation({
    mutationFn: async ({ lensmanId, status }) => {
      const response = await base44.functions.invoke('reviewCreatorApplication', { lensmanId, decision: status });
      if (response.data?.error) throw new Error(response.data.error);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-lensmen'] });
      queryClient.invalidateQueries({ queryKey: ['admin-creator-contacts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
    },
  });

  const approved = useMemo(() => lensmen.filter((l) => l.status === 'approved'), [lensmen]);
  const pending = useMemo(() => lensmen.filter((l) => l.status === 'pending'), [lensmen]);
  // Everything waiting on a founder about a booking or its money, most urgent first.
  const queue = useMemo(() => founderQueue(bookings, Date.now(), strays), [bookings, strays]);
  const needs = useMemo(() => needsYou({ queue, applications: pending, creators: approved }), [queue, pending, approved]);
  const people = needs.filter((item) => item.kind !== 'booking');
  const today = useMemo(
    () => ({
      stages: stageCounts(bookings),
      weeks: weeklyFees(bookings),
      total: feesEarned(bookings),
      held: heldForClients(bookings),
      upcoming: upcomingShoots(bookings),
    }),
    [bookings]
  );

  const firstName = String(user?.full_name || '').trim().split(/\s+/)[0] || 'there';

  return (
    <FounderShell user={user} active={view} counts={{ needs: needs.length, creators: pending.length }}>
      {view === 'today' && (
        <FounderToday
          {...today}
          firstName={firstName}
          needs={needs}
          creators={approved}
          loading={loadingBookings || loadingLensmen}
        />
      )}

      {view === 'needs' && (
        <div className="arch-tab ct fd">
          <RoomHead title="Needs you" lede="Money and bookings only you can settle come first." />
          {(queue.length > 0 || people.length === 0) && <FounderQueueList bookings={bookings} strays={strays} />}
          {people.length > 0 && (
            <section className={`ct-card ${queue.length ? 'fd-after' : ''}`} aria-label="Creators waiting on you">
              <NeedsList items={people} />
            </section>
          )}
        </div>
      )}

      {view === 'shoots' && (
        <FounderShoots bookings={bookings} stage={stage} loading={loadingBookings} error={bookingsError} />
      )}

      {view === 'creators' && (
        <div className="arch-tab ct fd">
          <RoomHead
            title="Creators"
            lede={tab === 'applications' ? 'Look at the person and their work, then make one clear call.' : 'Everyone clients can find and book right now.'}
          >
            <RoomTabs
              view="creators"
              label="Creators"
              value={tab === 'applications' ? 'applications' : 'live'}
              tabs={[
                { key: 'live', label: 'Live', count: approved.length },
                { key: 'applications', label: 'Applications', count: pending.length },
              ]}
            />
          </RoomHead>
          {tab === 'applications' ? (
            <AdminApplications
              applications={pending}
              contacts={creatorContacts}
              isLoading={loadingLensmen || loadingContacts}
              isError={lensmenError || contactsError}
              isSaving={reviewApplication.isPending}
              savingId={reviewApplication.variables?.lensmanId}
              saveError={reviewApplication.isError}
              onDecision={(application, status) => reviewApplication.mutate({ lensmanId: application.id, status })}
            />
          ) : (
            <FounderCreators creators={approved} loading={loadingLensmen} error={lensmenError} />
          )}
        </div>
      )}

      {view === 'money' && (
        <div className="arch-tab ct fd">
          <RoomHead title="Money" lede="Pay someone directly, or take a payment outside a booking.">
            <RoomTabs
              view="money"
              label="Money"
              value={tab === 'charge' ? 'charge' : 'pay'}
              tabs={[
                { key: 'pay', label: 'Pay a creator' },
                { key: 'charge', label: 'Take a payment' },
              ]}
            />
          </RoomHead>
          {tab === 'charge' ? <OneOffChargePanel /> : <PayCreatorPanel lensmen={lensmen} />}
          {/* On a laptop the rail says this. */}
          <p className="fd-reminder lg:hidden">
            This page can move money. Keep two-factor sign-in on. <Link to="/mfa?returnTo=%2Fadmin">Check it</Link>
          </p>
        </div>
      )}

      {view === 'log' && (
        <div className="arch-tab ct fd">
          <RoomHead
            title="Log"
            lede={tab === 'activity' ? 'What was done here, by whom, and how it ended.' : 'What people ask Stelli, and where the answers fall short.'}
          >
            <RoomTabs
              view="log"
              label="Log"
              value={tab === 'activity' ? 'activity' : 'questions'}
              tabs={[
                { key: 'questions', label: 'Questions' },
                { key: 'activity', label: 'Activity' },
              ]}
            />
          </RoomHead>
          {tab === 'activity' ? (
            <>
              <AdminActivity />
              <details className="fd-tools">
                <summary>Maintenance</summary>
                <DataFixCard />
              </details>
            </>
          ) : (
            <AdminFaqQuestions />
          )}
        </div>
      )}
    </FounderShell>
  );
}
