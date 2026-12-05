const labels = {
  noContractQr: ['No QR code', 'بدون کد QR', 'QR کوډ نشته'],
  contractQrHelp: ['Select a QR code held by the assigned technician or branch. Anyone scanning it can view this contract’s driver, owner, company and vehicle details.', 'کد QR تخنیکر یا نمایندگی مربوط را انتخاب کنید. هر اسکن‌کننده معلومات راننده، مالک، شرکت و واسطه این قرارداد را می‌بیند.', 'د ټاکلي تخنیکر یا څانګې QR کوډ غوره کړئ. هر سکین کوونکی د قرارداد د چلوونکي، مالک، شرکت او موټر معلومات لیدلای شي.'],
  linkedContract: ['Linked contract', 'قرارداد مرتبط', 'تړلی قرارداد'],
  inUse: ['This QR code is linked to a contract. Remove the link before returning or reassigning it.', 'این کد QR به قرارداد مرتبط است. پیش از برگشت یا تخصیص مجدد، ارتباط را حذف کنید.', 'دا QR کوډ له قرارداد سره تړلی دی. له بېرته سپارلو مخکې تړاو لرې کړئ.'],
  contractConflict: ['This QR code is already linked to another contract. Choose another code.', 'این کد به قرارداد دیگر مرتبط است. کد دیگری انتخاب کنید.', 'دا کوډ له بل قرارداد سره تړلی دی. بل کوډ غوره کړئ.'],
  contractAssignee: ['Select a QR code assigned to this technician or branch.', 'کد تخصیص‌شده به همین تخنیکر یا نمایندگی را انتخاب کنید.', 'همدې تخنیکر یا څانګې ته سپارل شوی کوډ غوره کړئ.'],
  title: ['QR codes', 'کدهای QR', 'QR کوډونه'],
  number: ['QR number', 'شماره QR', 'د QR شمېره'],
  one: ['Generate 1 QR code', 'ایجاد ۱ کد QR', '۱ QR کوډ جوړ کړئ'],
  five: ['Generate 5 QR codes', 'ایجاد ۵ کد QR', '۵ QR کوډونه جوړ کړئ'],
  intro: ['Generate and manage saved QR codes and technician assignments.', 'ایجاد و مدیریت کدهای QR و تخصیص به تخنیکران.', 'خوندي شوي QR کوډونه او تخنیکرانو ته سپارنې مدیریت کړئ.'],
  help: ['All QR codes open verification.panahgps.com, including codes generated locally.', 'تمام کدهای QR، حتی کدهای ایجادشده در سیستم محلی، verification.panahgps.com را باز می‌کنند.', 'ټول QR کوډونه، حتی په محلي سیستم کې جوړ شوي کوډونه، verification.panahgps.com پرانیزي.'],
  assigned: ['Assigned', 'تخصیص‌شده', 'سپارل شوی'],
  unassigned: ['Unassigned', 'تخصیص‌نشده', 'نه دی سپارل شوی'],
  status: ['Status', 'وضعیت', 'حالت'],
  technician: ['Technician', 'تخنیکر', 'تخنیکر'],
  date: ['Date', 'تاریخ', 'نېټه'],
  link: ['Open public page', 'باز کردن صفحه عمومی', 'عامه پاڼه پرانیزئ'],
  download: ['Download PNG', 'دانلود PNG', 'PNG ښکته کړئ'],
  print: ['Print codes', 'چاپ کدها', 'کوډونه چاپ کړئ'],
  empty: ['No QR codes found.', 'کد QR یافت نشد.', 'QR کوډ ونه موندل شو.'],
  loading: ['Loading…', 'در حال بارگذاری…', 'بارېږي…'],
  generating: ['Generating…', 'در حال ایجاد…', 'جوړېږي…'],
  assign: ['Assign QR codes', 'تخصیص کدهای QR', 'QR کوډونه وسپارئ'],
  select: ['Select technician', 'انتخاب تخنیکر', 'تخنیکر غوره کړئ'],
  choose: ['Select available QR codes', 'انتخاب کدهای QR موجود', 'شته QR کوډونه غوره کړئ'],
  all: ['All', 'همه', 'ټول'],
  search: ['Search number or technician', 'جستجوی شماره یا تخنیکر', 'شمېره یا تخنیکر ولټوئ'],
  available: ['Available QR codes', 'کدهای QR موجود', 'شته QR کوډونه'],
  inventoryHelp: ['Only unassigned QR codes are shown here. Generate new codes on the QR codes page.', 'فقط کدهای تخصیص‌نشده نمایش داده می‌شوند. کدهای جدید را در صفحه کدهای QR ایجاد کنید.', 'دلته یوازې نه سپارل شوي کوډونه ښودل کېږي. نوي کوډونه د QR کوډونو په پاڼه کې جوړ کړئ.'],
  saved: ['QR codes saved.', 'کدهای QR ذخیره شدند.', 'QR کوډونه خوندي شول.'],
  assignedSuccess: ['QR codes assigned successfully.', 'کدهای QR تخصیص داده شدند.', 'QR کوډونه وسپارل شول.'],
  returnedSuccess: ['QR code returned to inventory.', 'کد QR به گدام برگشت داده شد.', 'QR کوډ ګودام ته بېرته وسپارل شو.'],
  return: ['Return to inventory', 'برگشت به گدام', 'ګودام ته بېرته سپارل'],
  history: ['QR assignment history', 'تاریخچه تخصیص QR', 'د QR سپارنو تاریخچه'],
  returned: ['Returned', 'برگشت‌شده', 'بېرته سپارل شوی'],
  cancel: ['Cancel', 'لغو', 'لغوه'],
  retry: ['Retry', 'تلاش مجدد', 'بیا هڅه'],
  refresh: ['Refresh', 'تازه‌سازی', 'تازه کړئ'],
  failed: ['Unable to complete the request. Please try again.', 'درخواست انجام نشد. دوباره تلاش کنید.', 'غوښتنه بشپړه نه شوه. بیا هڅه وکړئ.'],
  migration: ['QR database setup is required. Apply the QR inventory and contract-details migrations in Supabase, then retry.', 'تنظیم دیتابیس QR لازم است. مایگریشن‌های گدام QR و معلومات قرارداد را در Supabase اجرا و دوباره تلاش کنید.', 'د QR ډیټابیس تنظیم اړین دی. په Supabase کې د QR ګودام او قرارداد معلوماتو مایګرېشنونه پلي او بیا هڅه وکړئ.'],
  unavailable: ['One of these QR codes is already assigned. Refresh and select available codes.', 'یکی از کدها قبلاً تخصیص داده شده است. فهرست را تازه کنید.', 'یو له کوډونو مخکې سپارل شوی دی. لېست تازه او شته کوډونه غوره کړئ.'],
  inactive: ['Choose an active technician from your account.', 'یک تخنیکر فعال از حساب خود انتخاب کنید.', 'له خپل حساب څخه فعال تخنیکر غوره کړئ.'],
  invalidDate: ['Use a valid date between the assignment date and today.', 'تاریخ معتبر بین تاریخ تخصیص و امروز وارد کنید.', 'د سپارلو نېټې او نن ترمنځ معتبره نېټه وکاروئ.'],
  selected: ['Selected', 'انتخاب‌شده', 'غوره شوي'],
  actions: ['Actions', 'عملیات', 'کړنې'],
}
export const qrText = language => Object.fromEntries(Object.entries(labels).map(([key, values]) => [key, values[{en:0,fa:1,ps:2}[language] ?? 0]]))
export function qrError(error, language) {
  const q = qrText(language)
  if (error?.message?.includes('QR_CONTRACT_IN_USE')) return q.inUse
  if (error?.message?.includes('QR_CONTRACT_CONFLICT')) return q.contractConflict
  if (error?.message?.includes('QR_CONTRACT_ASSIGNEE')) return q.contractAssignee
  if (['42P01', '42703', 'PGRST200', 'PGRST202', 'PGRST204', 'PGRST205'].includes(error?.code)) return q.migration
  if (error?.code === '23505') return q.unavailable
  if (error?.message?.includes('QR_TECHNICIAN_UNAVAILABLE')) return q.inactive
  if (error?.message?.includes('QR_DATE_INVALID')) return q.invalidDate
  return error?.message || q.failed
}
