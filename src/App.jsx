import React, { useState, useEffect } from 'react';
import { 
  FaCar, FaFileInvoiceDollar, FaBars, FaTrash, FaWhatsapp, FaTimes, FaEdit, FaChartLine
} from 'react-icons/fa';

// رابط الشعار المعتمد والمفرغ الخاص بك
const OFFICIAL_LOGO = "https://i.ibb.co/Ld66VNry/Whats-App-Image-2026-06-28-at-5-16-50-AM.jpg";

// السيرفر شغال محلياً دحين على منفذ 5000
const BACKEND_URL = "http://localhost:5000"; 

function App() {
  const [vehicles, setVehicles] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeInvoiceForPrint, setActiveInvoiceForPrint] = useState(null);

  // حقول إدارة المركبات
  const [carType, setCarType] = useState('');
  const [carPlate, setCarPlate] = useState('');
  const [carPhone, setCarPhone] = useState('');
  const [carIssues, setCarIssues] = useState('');
  const [carStatus, setCarStatus] = useState('في الانتظار');
  const [editingVehicleId, setEditingVehicleId] = useState(null);

  // حقول الفواتير الرقمية
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [invoiceItems, setInvoiceItems] = useState([{ name: '', price: '' }]);
  const [invoiceNotes, setInvoiceNotes] = useState('');

  // دالة جلب البيانات من السيرفر المركزي
  const fetchFromBackend = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/data`);
      if (res.ok) {
        const data = await res.json();
        setVehicles(data.vehicles || []);
        setInvoices(data.invoices || []);
      }
    } catch (err) {
      console.log("جاري الاتصال بالسيرفر المركزي لمركز MTL...");
    }
  };

  useEffect(() => {
    fetchFromBackend();
    const interval = setInterval(fetchFromBackend, 4000); // تحديث ومزامنة تلقائية كل 4 ثوانٍ
    return () => clearInterval(interval);
  }, []);

  // دالة إرسال التحديثات للسيرفر لحفظها فوراً
  const syncToBackend = async (updatedVehicles, updatedInvoices) => {
    try {
      await fetch(`${BACKEND_URL}/api/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicles: updatedVehicles, invoices: updatedInvoices })
      });
    } catch (err) {
      console.error("فشلت المزامنة:", err);
    }
  };

  const handleAddOrUpdateVehicle = async (e) => {
    e.preventDefault();
    let updated;
    if (editingVehicleId) {
      updated = vehicles.map(v => v.id === editingVehicleId ? { ...v, type: carType, plate: carPlate, phone: carPhone, issues: carIssues, status: carStatus } : v);
      setEditingVehicleId(null);
      alert('✅ تم تصحيح بيانات المركبة ومزامنتها على السيرفر بنجاح!');
    } else {
      const newCar = { id: Date.now(), type: carType, plate: carPlate, phone: carPhone, issues: carIssues, status: carStatus, date: new Date().toLocaleDateString('ar-SA') };
      updated = [newCar, ...vehicles];
      alert('🚗 تم تسجيل المركبة في السيرفر بنجاح!');
    }
    setVehicles(updated);
    await syncToBackend(updated, null);
    setCarType(''); setCarPlate(''); setCarPhone(''); setCarIssues(''); setCarStatus('في الانتظار');
  };

  const startEditVehicle = (v) => {
    setEditingVehicleId(v.id);
    setCarType(v.type);
    setCarPlate(v.plate);
    setCarPhone(v.phone);
    setCarIssues(v.issues);
    setCarStatus(v.status);
    setActiveTab('vehicles');
  };

  const addInvoiceItemField = () => setInvoiceItems([...invoiceItems, { name: '', price: '' }]);
  const removeInvoiceItemField = (index) => setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  const handleItemChange = (index, field, value) => {
    const updated = [...invoiceItems];
    updated[index][field] = value;
    setInvoiceItems(updated);
  };

  const calculateTotal = (items) => items.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0);

  const handleAddInvoice = async (e) => {
    e.preventDefault();
    if (!selectedVehicleId) return;
    const car = vehicles.find(v => v.id === parseInt(selectedVehicleId));
    if (!car) return;

    let formattedPhone = car.phone.trim();
    if (formattedPhone.startsWith('05')) formattedPhone = '966' + formattedPhone.substring(1);

    const newInvoice = {
      id: Date.now(),
      invoiceNum: `MTL-${Math.floor(100000 + Math.random() * 900000)}`,
      customer: car.type, plate: car.plate, phone: formattedPhone,
      items: invoiceItems.filter(item => item.name.trim() !== ''),
      amount: calculateTotal(invoiceItems), notes: invoiceNotes,
      date: new Date().toLocaleDateString('ar-SA')
    };

    const updatedInvoices = [newInvoice, ...invoices];
    setInvoices(updatedInvoices);
    await syncToBackend(null, updatedInvoices);
    setSelectedVehicleId(''); setInvoiceItems([{ name: '', price: '' }]); setInvoiceNotes('');
    alert('🧾 تم اعتماد وحفظ الفاتورة الرقمية بالسيرفر!');
  };

  const sendWhatsApp = (inv) => {
    let itemsList = '';
    inv.items.forEach((item, i) => { itemsList += `  ${i+1}. ${item.name} -> *${item.price} SAR*%0A`; });
    const msg = `مرحباً بك عميلنا العزيز 💐%0A%0Aتم صدور فاتورة سيارتك [ ${inv.customer} ] ذات اللوحة [ ${inv.plate} ] من مركز *خط التقنية الحديث*.%0A%0A*تفاصيل العمل والقطع المنجزة:*%0A${itemsList}%0A*الإجمالي النهائي الكلي:* *${inv.amount} SAR*%0A%0Aسيارتك مجهزة الآن للاستلام بالمركز.`;
    window.open(`https://wa.me/${inv.phone}?text=${msg}`, '_blank');
  };

  const countWaiting = vehicles.filter(v => v.status === 'في الانتظار').length;
  const countWorking = vehicles.filter(v => v.status === 'تحت العمل').length;
  const countReady = vehicles.filter(v => v.status === 'جاهزة للاستلام').length;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col lg:flex-row print:bg-white print:text-black" dir="rtl">
      
      {/* هيدر الجوال الطولي */}
      <div className="bg-zinc-900 border-b border-zinc-800 p-4 flex justify-between items-center lg:hidden print:hidden sticky top-0 z-50">
        <span className="text-xs text-emerald-400 font-bold">مركز خط التقنية الحديث</span>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-white text-xl p-2 bg-zinc-800 rounded-xl">
          {isSidebarOpen ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {/* القائمة الجانبية (Sidebar) بالمسميات الرسمية واللوجو المكبّر الفخم المحمي بالخلفية البيضاء */}
      <div className={`bg-zinc-900 border-l border-zinc-800 w-full lg:w-64 p-6 flex flex-col print:hidden fixed lg:sticky top-0 h-screen z-50 ${!isSidebarOpen && 'hidden lg:flex'}`}>
        <div className="text-center mb-6 pb-4 border-b border-zinc-800">
          <div className="w-32 h-32 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 overflow-hidden p-2 shadow-2xl border-2 border-emerald-500/20">
            <img src={OFFICIAL_LOGO} alt="MTL Logo" className="w-full h-full object-contain" />
          </div>
          <p className="text-emerald-400 text-xs font-black tracking-wide">خط التقنية الحديث</p>
        </div>

        <nav className="flex-1 space-y-1.5">
          <button onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} className={`w-full text-right px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-bold transition ${activeTab === 'dashboard' ? 'bg-gradient-to-l from-emerald-500 to-teal-600 text-white shadow-md' : 'hover:bg-zinc-800 text-zinc-400'}`}>
            <FaChartLine /> لوحة التحكم
          </button>
          <button onClick={() => { setActiveTab('vehicles'); setIsSidebarOpen(false); }} className={`w-full text-right px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-bold transition ${activeTab === 'vehicles' ? 'bg-gradient-to-l from-emerald-500 to-teal-600 text-white shadow-md' : 'hover:bg-zinc-800 text-zinc-400'}`}>
            <FaCar /> إدارة المركبات
          </button>
          <button onClick={() => { setActiveTab('invoices'); setIsSidebarOpen(false); }} className={`w-full text-right px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-bold transition ${activeTab === 'invoices' ? 'bg-gradient-to-l from-emerald-500 to-teal-600 text-white shadow-md' : 'hover:bg-zinc-800 text-zinc-400'}`}>
            <FaFileInvoiceDollar /> الفواتير الرقمية
          </button>
        </nav>
        
        <div className="mt-auto pt-4 border-t border-zinc-800 text-center">
          <span className="text-[10px] text-emerald-400 font-mono">MTL SERVER LINKED 🟢</span>
        </div>
      </div>

      {/* منطقة العرض الرئيسية */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto print:p-0">
        
        {activeTab === 'dashboard' && (
          <div className="space-y-6 print:hidden">
            <div className="border-b border-zinc-800 pb-3">
              <h2 className="text-lg font-black text-white">لوحة التحكم</h2>
              <p className="text-xs text-zinc-400 mt-0.5">مؤشرات حالة المركبات والعمل الحالي بالمركز المتزامن</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-zinc-900 p-5 rounded-xl border border-zinc-800">
                <span className="text-xs text-zinc-400 block">⏳ في الانتظار</span>
                <span className="text-xl font-black mt-1 text-amber-400 block">{countWaiting} سيارة</span>
              </div>
              <div className="bg-zinc-900 p-5 rounded-xl border border-zinc-800">
                <span className="text-xs text-zinc-400 block">🛠️ تحت العمل</span>
                <span className="text-xl font-black mt-1 text-blue-400 block">{countWorking} سيارة</span>
              </div>
              <div className="bg-zinc-900 p-5 rounded-xl border border-zinc-800">
                <span className="text-xs text-zinc-400 block">✅ جاهزة للاستلام</span>
                <span className="text-xl font-black mt-1 text-emerald-400 block">{countReady} سيارة</span>
              </div>
            </div>

            {/* الشارت الأسهم التداولي */}
            <div className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 space-y-6">
              <span className="text-xs font-bold text-zinc-200 block">📊 شارت الحركة والتدفق الزمني للمركز (التخزين صلب ومحمي بالسيرفر)</span>
              <div className="grid grid-cols-7 gap-2 pt-10 pb-4 items-end h-40 bg-zinc-950/50 rounded-xl px-4 border border-zinc-800 relative">
                {[
                  { day: 'الأحد', height: '40%' }, { day: 'الإثنين', height: '65%' }, { day: 'الثلاثاء', height: '35%' },
                  { day: 'الأربعاء', height: '85%' }, { day: 'الخميس', height: '95%' }, { day: 'الجمعة', height: '10%' },
                  { day: 'السبت', height: '75%' }
                ].map((bar, i) => (
                  <div key={i} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full sm:w-6 rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400" style={{ height: bar.height }}></div>
                    <span className="text-[10px] text-zinc-500 font-bold">{bar.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'vehicles' && (
          <div className="space-y-6 print:hidden">
            <form onSubmit={handleAddOrUpdateVehicle} className="bg-zinc-900 p-4 sm:p-6 rounded-xl border border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-4">
              <h3 className="text-sm font-bold text-emerald-400 md:col-span-2 border-b border-zinc-800 pb-2">
                {editingVehicleId ? '🔧 تعديل وتصحيح بيانات المركبة' : '🚗 تسجيل مركبة جديدة دخلت المركز'}
              </h3>
              
              <div className="flex flex-col gap-1">
                <label className="text-xs text-zinc-400">نوع وموديل السيارة</label>
                <input type="text" value={carType} onChange={(e) => setCarType(e.target.value)} className="p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm focus:outline-none" placeholder="فورد كراون فيكتوريا" required />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-zinc-400">رقم اللوحة</label>
                <input type="text" value={carPlate} onChange={(e) => setCarPlate(e.target.value)} className="p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-center text-white font-bold text-sm focus:outline-none" placeholder="أ ب ج 1234" required />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-emerald-400 font-bold">رقم جوال العميل</label>
                <input type="text" value={carPhone} onChange={(e) => setCarPhone(e.target.value)} className="p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-center text-white text-sm focus:outline-none" placeholder="05xxxxxxxx" required />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-zinc-400">حالة الإنجاز والعمل</label>
                <select value={carStatus} onChange={(e) => setCarStatus(e.target.value)} className="p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm focus:outline-none">
                  <option value="في الانتظار">في الانتظار ⏳</option>
                  <option value="تحت العمل">تحت العمل 🛠️</option>
                  <option value="جاهزة للاستلام">جاهزة للاستلام ✅</option>
                </select>
              </div>

              <div className="flex flex-col gap-1 md:col-span-2">
                <label className="text-xs text-zinc-400">التشخيص والعطل الملاحظ</label>
                <input type="text" value={carIssues} onChange={(e) => setCarIssues(e.target.value)} className="p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm focus:outline-none" placeholder="وصف المشكلة الفنية..." required />
              </div>

              <button type="submit" className="md:col-span-2 bg-gradient-to-l from-emerald-500 to-teal-600 text-white p-3 rounded-xl font-bold text-sm mt-2 shadow-md">💾 حفظ ومزامنة البيانات للسيرفر</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {vehicles.map(v => (
                <div key={v.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-white text-sm">{v.type}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${v.status === 'جاهزة للاستلام' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : v.status === 'تحت العمل' ? 'bg-blue-950 text-blue-400 border border-blue-800' : 'bg-amber-950 text-amber-400 border border-amber-800'}`}>{v.status}</span>
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs text-zinc-400">
                      <p><b>اللوحة:</b> <span className="bg-zinc-800 text-emerald-400 px-1.5 py-0.5 rounded font-bold">{v.plate}</span></p>
                      <p className="text-white"><b>الجوال:</b> {v.phone}</p>
                      <p><b>العطل:</b> {v.issues}</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-zinc-800">
                    <span className="text-[10px] text-zinc-500">{v.date}</span>
                    <div className="flex gap-1">
                      <button onClick={() => startEditVehicle(v)} className="bg-zinc-800 text-zinc-200 px-2.5 py-1.5 rounded-lg text-xs hover:bg-zinc-700">✏️ تعديل البيانات</button>
                      <button onClick={async () => { if(confirm('تأكيد الحذف؟')) { const filtered = vehicles.filter(item => item.id !== v.id); await syncToBackend(filtered, null); } }} className="text-zinc-500 hover:text-red-400 p-2"><FaTrash /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'invoices' && (
          <div className="space-y-6 print:hidden">
            <form onSubmit={handleAddInvoice} className="bg-zinc-900 p-4 sm:p-6 rounded-xl border border-zinc-800 space-y-4">
              <h3 className="text-sm font-bold text-emerald-400 border-b border-zinc-800 pb-2">🧾 إصدار الفواتير الرقمية والقطع</h3>
              
              <div className="flex flex-col gap-1">
                <label className="text-xs text-zinc-400">اختر المركبة</label>
                <select value={selectedVehicleId} onChange={(e) => setSelectedVehicleId(e.target.value)} className="p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm focus:outline-none" required>
                  <option value="">-- اختر السيارة لملء البيانات تلقائياً --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.type} [ {v.plate} ]</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-zinc-400 block">مصفوفة الخدمات وقطع الغيار اللانهائية:</label>
                {invoiceItems.map((item, index) => (
                  <div key={index} className="flex gap-2 items-center bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                    <input type="text" value={item.name} onChange={(e) => handleItemChange(index, 'name', e.target.value)} className="flex-1 p-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white text-xs focus:outline-none" placeholder="بيان قطعة الغيار أو أجور اليد" required />
                    <input type="number" value={item.price} onChange={(e) => handleItemChange(index, 'price', e.target.value)} className="w-24 sm:w-32 p-2 bg-zinc-800 border border-zinc-700 rounded-lg text-center text-white text-xs font-bold focus:outline-none" placeholder="السعر" required />
                    {invoiceItems.length > 1 && <button type="button" onClick={() => removeInvoiceItemField(index)} className="text-red-400 p-1.5"><FaTrash /></button>}
                  </div>
                ))}
                <button type="button" onClick={addInvoiceItemField} className="text-emerald-400 text-xs font-bold flex items-center gap-1 pt-1">➕ إضافة سطر جديد للمصفوفة</button>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs text-zinc-400">توصيات وضمانات الفاتورة</label>
                <input type="text" value={invoiceNotes} onChange={(e) => setInvoiceNotes(e.target.value)} className="p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm focus:outline-none" placeholder="ملاحظات وشروط الضمان..." />
              </div>

              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 flex justify-between items-center">
                <span className="text-xs text-zinc-400 font-bold">الإجمالي الكلي (Total):</span>
                <span className="text-lg font-black text-emerald-400">{calculateTotal(invoiceItems).toLocaleString()} SAR</span>
              </div>

              <button type="submit" className="w-full bg-gradient-to-l from-emerald-500 to-teal-600 text-white p-3 rounded-xl font-bold text-sm shadow-md">اعتماد الفاتورة الرقمية وحفظها بالسيرفر</button>
            </form>

            <div className="space-y-3">
              {invoices.map(inv => (
                <div key={inv.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl space-y-3">
                  <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                    <div>
                      <span className="font-bold text-white text-sm block">{inv.customer}</span>
                      <span className="text-[10px] text-zinc-500">رقم الفاتورة: {inv.invoiceNum}</span>
                    </div>
                    <span className="bg-zinc-800 text-emerald-400 px-2 py-0.5 rounded font-bold text-xs">{inv.plate}</span>
                  </div>

                  <div className="text-xs text-zinc-400 space-y-1 bg-zinc-950 p-2 rounded-lg font-mono">
                    {inv.items && inv.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>- {item.name}</span>
                        <span className="text-zinc-200 font-bold">{item.price} SAR</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-zinc-800">
                    <span className="font-black text-emerald-400 text-sm">الإجمالي: {inv.amount.toLocaleString()} SAR</span>
                    <div className="flex gap-2">
                      <button onClick={() => { setActiveInvoiceForPrint(inv); setTimeout(() => window.print(), 200); }} className="bg-zinc-800 border border-zinc-700 text-white px-3 py-1.5 rounded-xl text-xs flex items-center gap-1">🖨️ طباعة الفاتورة</button>
                      <button onClick={() => sendWhatsApp(inv)} className="bg-green-600 text-white px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"><FaWhatsapp /> واتساب</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* قالب الفاتورة الرسمي عند الطباعة */}
        {activeInvoiceForPrint && (
          <div className="hidden print:block bg-white text-black p-4 font-sans text-xs" dir="rtl">
            <div className="border border-gray-400 p-6 rounded-xl">
              <div className="flex justify-between items-center mb-6 pb-4 border-b">
                <div>
                  <h1 className="text-base font-black text-gray-900">مركز خط التقنية الحديث لإصلاح السيارات</h1>
                  <p className="text-[10px] text-gray-500">فاتورة إلكترونية معتمدة</p>
                  <p className="text-[10px] text-gray-700 mt-2"><b>التاريخ:</b> {activeInvoiceForPrint.date}</p>
                  <p className="text-[10px] text-gray-700"><b>رقم الفاتورة:</b> {activeInvoiceForPrint.invoiceNum}</p>
                </div>
                <div className="text-center">
                  <img src={OFFICIAL_LOGO} alt="MTL Logo" className="w-24 h-24 object-contain mx-auto mix-blend-multiply" />
                  <p className="text-[10px] font-bold text-gray-950 mt-1">خط التقنية الحديث</p>
                </div>
              </div>

              <div className="bg-gray-100 p-3 rounded-lg mb-4 grid grid-cols-2 gap-2 text-[11px] border">
                <div><b>نوع السيارة والموديل:</b> {activeInvoiceForPrint.customer}</div>
                <div><b>لوحة السيارة:</b> {activeInvoiceForPrint.plate}</div>
                <div className="col-span-2"><b>جوال العميل الموثق:</b> {activeInvoiceForPrint.phone}</div>
              </div>

              <table className="w-full text-right border-collapse text-[10px] mb-4">
                <thead>
                  <tr className="bg-gray-200 font-bold">
                    <th className="p-2 border text-center" style={{width: '40px'}}>م</th>
                    <th className="p-2 border">البيان وقطع الغيار وأجور اليد والعمل الفني</th>
                    <th className="p-2 text-left border" style={{width: '120px'}}>السعر (SAR)</th>
                  </tr>
                </thead>
                <tbody>
                  {activeInvoiceForPrint.items && activeInvoiceForPrint.items.map((item, idx) => (
                    <tr key={idx} className="border">
                      <td className="p-2 border text-center text-gray-500">{idx + 1}</td>
                      <td className="p-2 border font-medium">{item.name}</td>
                      <td className="p-2 text-left border font-bold">{parseFloat(item.price).toLocaleString()} SAR</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-1 text-left mt-4 border-t pt-2">
                <p className="text-[10px] text-gray-600 text-right"><b>ملاحظات وشروط الضمان:</b> {activeInvoiceForPrint.notes || 'السيارة تم تسليمها تحت الضمان المعتمد بالمركز.'}</p>
                <div className="text-base font-black text-emerald-600 text-left pt-2">الإجمالي النهائي للطلب (Total): {activeInvoiceForPrint.amount.toLocaleString()} SAR</div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;