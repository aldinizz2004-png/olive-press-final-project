import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncView } from '../components/AsyncView';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { SEARCH_DELAY_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatDate } from '../lib/format';
import { customerService } from '../services/adminService';

export function CustomersPage() {
  const [input, setInput] = useState('');
  const search = useDebouncedValue(input.trim(), SEARCH_DELAY_MS);
  const [page, setPage] = useState(1);
  const customers = useAsync((signal) => customerService.list(search, page, signal), [search, page]);

  return (
    <>
      <PageHeader title="Customers" text="Contact details and order history for every customer account." />
      <div className="mb-3 search-box">
        <label htmlFor="customer-search" className="visually-hidden">Search customers</label>
        <input id="customer-search" type="search" className="form-control rounded-pill" placeholder="Search by name or email" value={input} onChange={(event) => { setInput(event.target.value); setPage(1); }} />
      </div>
      <AsyncView status={customers.status} error={customers.error} onRetry={customers.reload} loadingLabel="Loading customers">
        {customers.data === null || customers.data.items.length === 0 ? (
          <EmptyState title={search === '' ? 'No customers yet' : 'No matching customers'} text={search === '' ? 'Customers appear here after they register.' : 'Try another name or email.'} />
        ) : (
          <>
            <div className="card glass overflow-hidden">
              <div className="table-responsive">
                <table className="table table-glass table-hover customers-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col">Phone</th>
                      <th scope="col">Joined</th>
                      <th scope="col" className="text-end">Orders</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.data.items.map((customer) => (
                      <tr key={customer.id}>
                        <td><Link to={`/customers/${customer.id}`} className="row-link">{customer.fullName}</Link></td>
                        <td className="text-body-secondary">{customer.email}</td>
                        <td className="text-body-secondary">{customer.phone ?? '–'}</td>
                        <td className="text-body-secondary">{formatDate(customer.createdAtUtc)}</td>
                        <td className="text-end num">{customer.ordersCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <Pagination page={customers.data.page} totalPages={customers.data.totalPages} onChange={setPage} />
          </>
        )}
      </AsyncView>
    </>
  );
}
