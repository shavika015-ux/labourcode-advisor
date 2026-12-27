import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { short } from '../staff/data';
import { Chip, Nothing, Pill, Title, type Tone } from '../staff/ui';
import { api } from './common';

interface Order {
  id: number; status: string; createdAt: string; orderNo?: string; company: string; service?: string; email?: string; total?: number;
  paymentStatus?: string; signedCopy?: string; linkExpired: boolean; login: 'locked' | 'password_sent' | 'password_set' | 'active';
}
const approved = (o: Order) => ['approved', 'signed', 'active'].includes(o.status);
const paid = (o: Order) => o.paymentStatus && o.paymentStatus !== 'awaiting_transfer';
const payment = (o: Order): [string, Tone] => !o.paymentStatus ? ['—', 'grey'] : paid(o) ? [o.paymentStatus.includes('mock') ? 'Paid (test)' : 'Paid', 'green'] : ['Awaited', 'amber'];
const agreement = (o: Order): [string, Tone] => o.status === 'signed' ? ['Signed copy uploaded', 'green'] : approved(o) ? ['Approved online', 'green']
  : o.status === 'cancelled' ? ['Cancelled', 'grey'] : o.linkExpired ? ['Link expired', 'red'] : o.status === 'awaiting' ? ['Link sent', 'amber'] : ['Not sent', 'grey'];
const login: Record<Order['login'], [string, Tone]> = { locked: ['Locked', 'grey'], password_sent: ['Password link sent', 'amber'], password_set: ['Password set', 'green'], active: ['Active', 'green'] };
const FILTERS: [string, (o: Order) => boolean][] = [
  ['All', () => true], ['Agreement pending', (o) => !approved(o) && o.status !== 'cancelled'],
  ['Password not set', (o) => o.login === 'password_sent'], ['Active', (o) => o.login === 'active'],
];

export function Agreements() {
  const query = useQuery({ queryKey: ['orders'], queryFn: () => api<Order[]>('/orders') });
  const [filter, setFilter] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const orders = query.data ?? [];
  const shown = orders.filter(FILTERS[filter][1]);
  const order = shown.find((o) => o.id === selected) ?? shown[0];

  const send = async (path: string) => {
    setBusy(true);
    try {
      const sent = await api<{ preview?: { link?: string } }>(path, {});
      setLink(sent.preview?.link ?? '');
      if (!sent.preview) window.alert('The agreement link was emailed.');
      await query.refetch();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Could not send.');
    }
    setBusy(false);
  };

  if (query.isLoading) return <p role="status" className="sw-panel p-6 text-sm">Loading orders…</p>;
  if (query.isError) return <p role="alert" className="sw-panel p-6 text-sm">Orders couldn’t load. Only a Super Admin can see them.</p>;
  return (
    <>
      <Title title="Orders & agreements" sub="A client login opens only after the agreement is approved or a signed copy is uploaded." />
      <div className="mb-4 flex flex-wrap gap-2">{FILTERS.map(([name, test], i) => <Pill key={name} active={filter === i} onClick={() => setFilter(i)}>{name} ({orders.filter(test).length})</Pill>)}</div>
      <div className="sw-panel overflow-x-auto">
        <table className="owner-table w-full min-w-[640px]"><thead><tr>{['Client', 'Package', 'Payment', 'Agreement', 'Client login'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{shown.map((o) => (
            <tr key={o.id} className={cn('cursor-pointer', order?.id === o.id && 'bg-[#fdf1e2]')} onClick={() => { setSelected(o.id); setLink(''); }} data-testid={`row-order-${o.id}`}>
              <td><button type="button" className="text-left font-bold">{o.company}</button><span className="block text-[11px] text-[#6b7d8d]">{o.orderNo ?? `#${o.id}`} · {short(o.createdAt.slice(0, 10))}</span></td>
              <td>{o.service ?? '—'}</td>
              <td><Chip tone={payment(o)[1]}>{payment(o)[0]}</Chip></td><td><Chip tone={agreement(o)[1]}>{agreement(o)[0]}</Chip></td><td><Chip tone={login[o.login][1]}>{login[o.login][0]}</Chip></td>
            </tr>
          ))}</tbody></table>
        {!shown.length && <Nothing>No orders in this group.</Nothing>}
      </div>
      {order && (
        <section className="sw-panel mt-4 grid gap-4 p-5 md:grid-cols-2">
          <div>
            <h2 className="text-[17px] font-bold text-navy">{order.company}</h2>
            <p className="text-[12px] text-[#6b7d8d]">{[order.service, order.email, order.total && `₹${order.total.toLocaleString('en-IN')}`].filter(Boolean).join(' · ')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {order.status === 'pending' && order.paymentStatus === 'awaiting_transfer' && <button type="button" className="sw-button sw-button-primary" disabled={busy} onClick={() => window.confirm(`Has the bank transfer from ${order.company} arrived?`) && void send(`/orders/${order.id}/confirm-payment`)} data-testid={`button-confirm-transfer-${order.id}`}>Transfer received</button>}
              {order.status === 'awaiting' && order.email && <button type="button" className="sw-button sw-button-primary" disabled={busy} onClick={() => void send(`/orders/${order.id}/resend`)}>Resend agreement link</button>}
              {order.signedCopy && <a className="sw-button" href={`/api/storage${order.signedCopy}`} download>Download signed copy</a>}
            </div>
            {link && <p className="mt-3 text-[12px]">Preview only, no email was sent. <a className="font-bold text-rust underline" href={`${import.meta.env.BASE_URL.replace(/\/$/, '')}${link}`}>Open the agreement link</a></p>}
          </div>
          <ol className="space-y-2 text-[12.5px]">{([['Payment received', Boolean(paid(order))], ['Agreement link emailed', order.status !== 'pending' && order.status !== 'cancelled'], ['Agreement approved', approved(order)], ['Password link emailed', order.login !== 'locked'], ['Client logged in', order.login === 'active']] as const).map(([name, done]) => <li key={name} className={cn('flex items-center gap-2', done ? 'font-bold text-navy' : 'text-[#6b7d8d]')}><span aria-hidden="true" className={cn('flex size-5 items-center justify-center rounded-full text-[10px]', done ? 'bg-[#e3f4ea] text-[#1f7a45]' : 'bg-[#eef1f5]')}>{done ? '✓' : '○'}</span>{name}</li>)}</ol>
        </section>
      )}
    </>
  );
}
