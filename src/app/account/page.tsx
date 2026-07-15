import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import api from '@/lib/woocommerce';
import Navbar from '@/components/layout/Navbar';
import AccountDashboard from './AccountDashboard';

interface WCOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  billing: { email: string };
  line_items: Array<unknown>;
}

interface WCCustomer {
  first_name: string;
  last_name: string;
  billing: {
    phone?: string;
    address_1?: string;
    address_2?: string;
    city?: string;
    state?: string;
    postcode?: string;
  };
}

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  // Fetch customer data and orders in parallel
  let customer = {
    firstName: '',
    lastName: '',
    phone: '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    postcode: '',
  };

  let orders: Array<{
    id: number;
    number: string;
    status: string;
    date: string;
    total: string;
    itemCount: number;
  }> = [];

  await Promise.all([
    // Customer profile + address
    (async () => {
      try {
        const { data } = await api.get(`customers/${session.id}`);
        const wc = data as WCCustomer;
        customer = {
          firstName: wc.first_name ?? '',
          lastName: wc.last_name ?? '',
          phone: wc.billing?.phone ?? '',
          address1: wc.billing?.address_1 ?? '',
          address2: wc.billing?.address_2 ?? '',
          city: wc.billing?.city ?? '',
          state: wc.billing?.state ?? '',
          postcode: wc.billing?.postcode ?? '',
        };
      } catch {
        // use defaults
      }
    })(),

    // Orders
    (async () => {
      try {
        const { data } = await api.get('orders', {
          search: session.email,
          per_page: 20,
        });
        orders = (data as WCOrder[])
          .filter((o) => o.billing.email.toLowerCase() === session.email.toLowerCase())
          .map((o) => ({
            id: o.id,
            number: o.number,
            status: o.status,
            date: o.date_created,
            total: o.total,
            itemCount: o.line_items.length,
          }));
      } catch {
        // WC unreachable — show empty
      }
    })(),
  ]);

  return (
    <>
      <Navbar />
      <AccountDashboard
        email={session.email}
        customer={customer}
        orders={orders}
      />
    </>
  );
}
