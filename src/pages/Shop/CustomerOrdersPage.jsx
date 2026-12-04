import React, { useEffect, useState, useRef } from 'react';
import { Alert, Button, Card, Descriptions, Empty, Modal, Pagination, Popconfirm, Space, Spin, Tag, Upload } from 'antd';
import { useNavigate } from 'react-router';
import { fetchCustomerOrders, fetchCustomerOrder, cancelCustomerOrder, uploadKhqrReceiptApi, downloadCustomerReceipt } from '../../services/cartCheckoutService';

const money = value => `$${Number(value).toFixed(2)}`;
const label = value => String(value || 'Unknown').replaceAll('_', ' ');
const awaiting = o => o.payment_method === 'khqr' && o.payment_status === 'pending' && !!o.payment_submitted_at;
const paymentLabel = o => awaiting(o) ? 'Awaiting verification' : o.payment_method === 'cod' && o.payment_status === 'pending' ? 'Pay on delivery' : label(o.payment_status);
const canPay = o => o.order_status === 'pending' && o.payment_method === 'khqr' && ['pending', 'failed'].includes(o.payment_status) && !o.payment_submitted_at && Date.parse(o.expires_at) > Date.now();
const canCancel = o => o.order_status === 'pending' && !awaiting(o) && ['pending', 'failed', 'paid'].includes(o.payment_status);

export default function CustomerOrdersPage({ authToken }) {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [, tick] = useState(0);
  useEffect(() => { const timer = setInterval(() => tick(n => n + 1), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    fetchCustomerOrders(authToken, page, 10).then(result => {
      if (active) { setOrders(result.orders); setPagination(result.pagination); }
    }).catch(e => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [authToken, page, revision]);
  async function run(action, inDetail = true) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setDetailError('');
    if (!inDetail) setError('');
    try { await action(); } catch (e) { (inDetail ? setDetailError : setError)(e.message || 'Request failed.'); }
    finally { lock.current = false; setBusy(false); }
  }
  const refresh = () => setRevision(n => n + 1);
  function openOrder(id) { run(async () => { setDetail(await fetchCustomerOrder(id, authToken)); setFile(null); }, false); }
  function updateOrder(action) { run(async () => { setDetail(await action()); setFile(null); refresh(); }); }
  function download() { run(async () => {
    const blob = await downloadCustomerReceipt(detail.id, authToken);
    const url = URL.createObjectURL(blob);
    const ext = ({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[blob.type] || 'jpg';
    const a = document.createElement('a'); a.href = url; a.download = `receipt-${detail.id}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }); }
  return <div style={{maxWidth: 1140, margin: '0 auto', padding: '32px 24px'}}>
    <Space wrap style={{marginBottom: 20}}><h1 style={{margin: 0}}>My Orders</h1><Button onClick={refresh} disabled={loading || busy}>Refresh</Button><Button onClick={() => navigate('/shop/products')}>Continue shopping</Button></Space>
    {error && <Alert type="error" showIcon message={error} style={{marginBottom: 16}} />}
    <Spin spinning={loading || (busy && !detail)}>
      {!loading && !error && !orders.length && <Empty description="No orders yet" />}
      <div style={{display: 'grid', gap: 16}}>{orders.map(o => <Card key={o.id} title={o.reference} extra={<Button disabled={busy} onClick={() => openOrder(o.id)}>View details</Button>}>
        <Space wrap><Tag color="blue">{label(o.order_status)}</Tag><Tag color="gold">{paymentLabel(o)}</Tag><strong>{money(o.total)}</strong><span>{o.ordered_at ? new Date(o.ordered_at).toLocaleString() : ''}</span></Space>
        <p>{o.items.map(i => `${i.name} × ${i.quantity}`).join(', ')}</p>
        {canPay(o) && <Button type="primary" disabled={busy} onClick={() => openOrder(o.id)}>Continue payment</Button>}
      </Card>)}</div>
      {pagination && <Pagination style={{marginTop: 24}} current={page} pageSize={pagination.perPage || 10} total={pagination.total || 0} showSizeChanger={false} onChange={setPage} />}
    </Spin>
    <Modal title={detail?.reference || 'Order details'} open={!!detail} footer={null} width={680} closable={!busy} maskClosable={!busy} keyboard={!busy} onCancel={() => { if (!busy) { setDetail(null); setFile(null); } }}>
      {detail && <Space direction="vertical" size="middle" style={{width:'100%'}}>
        {detailError && <Alert type="error" showIcon message={detailError} />}
        <Descriptions bordered size="small" column={1} items={[
          {key:'order',label:'Order status',children:label(detail.order_status)},
          {key:'payment',label:'Payment',children:paymentLabel(detail)},
          {key:'method',label:'Method',children:detail.payment_method === 'khqr' ? 'ABA KHQR' : 'Cash on delivery'},
          {key:'address',label:'Delivery address',children:detail.address ? [detail.address.recipient,detail.address.phone,detail.address.address_line,detail.address.city,detail.address.province,detail.address.postal_code].filter(Boolean).join(', ') : '—'},
          {key:'subtotal',label:'Subtotal',children:money(detail.subtotal)},
          {key:'delivery',label:'Delivery fee',children:money(detail.delivery_fee)},
          {key:'total',label:'Order total',children:money(detail.total)}
        ]}/>
        {detail.items.map(i => <div key={i.id || i.productId} style={{display:'flex',justifyContent:'space-between'}}><span>{i.name} × {i.quantity}</span><strong>{money(i.price*i.quantity)}</strong></div>)}
        {awaiting(detail) && <Alert type="info" showIcon message="Receipt submitted. Please wait for admin verification." />}
        {detail.payment_status === 'failed' && detail.order_status === 'pending' && <Alert type="warning" showIcon message="Receipt rejected. Check your existing transfer before paying again." />}
        {canPay(detail) && <Card title="Complete KHQR payment">
          <p>Amount due: <strong>{money(detail.total)}</strong></p><p>Submit before: {new Date(detail.expires_at).toLocaleString()}</p>
          <img src="/image/aba-khqr.jpg" alt="ABA KHQR payment code" style={{maxWidth:'100%',maxHeight:320,objectFit:'contain'}} />
          <p>If you already transferred the money, upload your receipt instead of paying twice.</p>
          <Upload accept="image/jpeg,image/png,image/webp" maxCount={1} disabled={busy} beforeUpload={f => { if (!['image/jpeg','image/png','image/webp'].includes(f.type) || f.size > 5*1024*1024) { setDetailError('Choose a JPG, PNG or WEBP image up to 5 MB.'); return Upload.LIST_IGNORE; } setFile(f); setDetailError(''); return false; }} onRemove={() => setFile(null)}><Button disabled={busy}>Select receipt</Button></Upload>
          <Button style={{marginTop:12}} type="primary" loading={busy} disabled={!file} onClick={() => updateOrder(() => uploadKhqrReceiptApi(detail.id,file,authToken))}>Submit for verification</Button>
        </Card>}
        {detail.order_status === 'pending' && detail.payment_method === 'khqr' && !awaiting(detail) && !canPay(detail) && ['pending','failed'].includes(detail.payment_status) && <Alert type="warning" message="Payment window closed. Refresh to check the latest order status." />}
        <Space wrap>
          <Button disabled={busy} onClick={() => updateOrder(() => fetchCustomerOrder(detail.id,authToken))}>Refresh status</Button>
          {detail.has_receipt && <Button disabled={busy} onClick={download}>Download receipt</Button>}
          {canCancel(detail) && <Popconfirm title="Cancel this order?" description="If you already transferred money, contact the store before cancelling." onConfirm={() => updateOrder(() => cancelCustomerOrder(detail.id,authToken))}><Button danger disabled={busy}>Cancel order</Button></Popconfirm>}
        </Space>
      </Space>}
    </Modal>
  </div>;
}
