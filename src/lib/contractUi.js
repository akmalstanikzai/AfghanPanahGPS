import {installationText} from './installationText'
import { financeUi } from './financeUi'
const messages = {
 "No matching results.": {en:"No matching results.",fa:"نتیجه‌ای یافت نشد.",ps:"پایله ونه موندل شوه."},
 "Open Edit before saving this contract.": {en:"Open Edit before saving this contract.",fa:"برای ذخیره این قرارداد، ابتدا ویرایش را باز کنید.",ps:"د دې قرارداد د خوندي کولو لپاره لومړی سمون پرانیزئ."},
 "Contract not found. Refresh and try again.": {en:"Contract not found. Refresh and try again.",fa:"قرارداد یافت نشد. صفحه را تازه کرده دوباره تلاش کنید.",ps:"قرارداد ونه موندل شو. پاڼه تازه او بیا هڅه وکړئ."},

 "Contract saved successfully.": {en:"Contract saved successfully.",fa:"قرارداد با موفقیت ذخیره شد.",ps:"قرارداد په بریالیتوب خوندي شو."},
 "Edits update the same contract. Renewals create a new contract.": {en:"Edits update the same contract. Renewals create a new contract.",fa:"ویرایش در همان قرارداد ذخیره می‌شود. تمدید قرارداد جدید ایجاد می‌کند.",ps:"سمون په هماغه قرارداد کې خوندي کېږي. تمدید نوی قرارداد جوړوي."},

  "ثبت و صدور قرارداد افغان پناه (GPS)": {
    "fa": "ثبت و صدور قرارداد افغان پناه (GPS)",
    "en": "Afghan Panah GPS contract",
    "ps": "د افغان پناه GPS قرارداد"
  },
  "معلومات را وارد کرده و دکمه دریافت فایل PDF را کلیک کنید.": {
    "fa": "معلومات را وارد کرده و دکمه دریافت فایل PDF را کلیک کنید.",
    "en": "Enter the details, save the contract, then download or print it.",
    "ps": "معلومات ولیکئ، قرارداد خوندي کړئ، بیا یې ښکته یا چاپ کړئ."
  },
  "دری": {
    "fa": "دری",
    "en": "Dari",
    "ps": "دري"
  },
  "پښتو": {
    "fa": "پښتو",
    "en": "Pashto",
    "ps": "پښتو"
  },
  "چاپ (Print)": {
    "fa": "چاپ (Print)",
    "en": "Print",
    "ps": "چاپ"
  },
  "۱. مشخصات و پرداخت‌های مالی قرارداد": {
    "fa": "۱. مشخصات و پرداخت‌های مالی قرارداد",
    "en": "1. Contract details and payments",
    "ps": "۱. د قرارداد معلومات او پیسې"
  },
  "نمبر مسلسل قرارداد": {
    "fa": "نمبر مسلسل قرارداد",
    "en": "Contract number",
    "ps": "د قرارداد شمېره"
  },
  "نوعیت قرارداد": {
    "fa": "نوعیت قرارداد",
    "en": "Contract type",
    "ps": "د قرارداد ډول"
  },
  "جدید (New)": {
    "fa": "جدید (New)",
    "en": "New",
    "ps": "نوی"
  },
  "تمدیدی (Renewal)": {
    "fa": "تمدیدی (Renewal)",
    "en": "Renewal",
    "ps": "تمدید"
  },
  "تاریخ آغاز": {
    "fa": "تاریخ آغاز",
    "en": "Start date",
    "ps": "د پیل نېټه"
  },
  "تاریخ ختم": {
    "fa": "تاریخ ختم",
    "en": "Expiry date",
    "ps": "د پای نېټه"
  },
  "قیمت دستگاه (افغانی)": {
    "fa": "قیمت دستگاه (افغانی)",
    "en": "Device price (AFN)",
    "ps": "د آلې بیه (افغانۍ)"
  },
  "فیس خدمات ۱۲ ماهه": {
    "fa": "فیس خدمات ۱۲ ماهه",
    "en": "12-month service fee",
    "ps": "د ۱۲ میاشتو خدماتو فیس"
  },
  "مجموعه به عدد": {
    "fa": "مجموعه به عدد",
    "en": "Total amount",
    "ps": "ټولې پیسې"
  },
  "مجموعه به حروف": {
    "fa": "مجموعه به حروف",
    "en": "Total amount in words",
    "ps": "ټولې پیسې په تورو"
  },
  "۲. مشخصات آله ردیاب (G.P.S)": {
    "fa": "۲. مشخصات آله ردیاب (G.P.S)",
    "en": "2. GPS device details",
    "ps": "۲. د GPS آلې معلومات"
  },
  "نمبر IMEI": {
    "fa": "نمبر IMEI",
    "en": "IMEI number",
    "ps": "د IMEI شمېره"
  },
  "شماره سیم‌کارت": {
    "fa": "شماره سیم‌کارت",
    "en": "SIM number",
    "ps": "د سیمکارت شمېره"
  },
  "مدت گرانتی": {
    "fa": "مدت گرانتی",
    "en": "Warranty period",
    "ps": "د تضمین موده"
  },
  "نوعیت آله (دستگاه)": {
    "fa": "نوعیت آله (دستگاه)",
    "en": "Device type",
    "ps": "د آلې ډول"
  },
  "۳. مشخصات مالک واسطه، راننده و شرکت ترانسپورتی": {
    "fa": "۳. مشخصات مالک واسطه، راننده و شرکت ترانسپورتی",
    "en": "3. Owner, driver and transportation company",
    "ps": "۳. د مالک، چلوونکي او ترانسپورټي شرکت معلومات"
  },
  "مالک واسطه": {
    "fa": "مالک واسطه",
    "en": "Vehicle owner",
    "ps": "د موټر مالک"
  },
  "اسم مالک": {
    "fa": "اسم مالک",
    "en": "Owner name",
    "ps": "د مالک نوم"
  },
  "شماره تماس": {
    "fa": "شماره تماس",
    "en": "Phone number",
    "ps": "د اړیکې شمېره"
  },
  "نمبر تذکره": {
    "fa": "نمبر تذکره",
    "en": "National ID number",
    "ps": "د تذکرې شمېره"
  },
  "آدرس": {
    "fa": "آدرس",
    "en": "Address",
    "ps": "پته"
  },
  "راننده واسطه": {
    "fa": "راننده واسطه",
    "en": "Vehicle driver",
    "ps": "موټر چلوونکی"
  },
  "اسم راننده": {
    "fa": "اسم راننده",
    "en": "Driver name",
    "ps": "د چلوونکي نوم"
  },
  "خط سیر (لین)": {
    "fa": "خط سیر (لین)",
    "en": "Route",
    "ps": "د تګ لاره"
  },
  "ترمینل / هډه": {
    "fa": "ترمینل / هډه",
    "en": "Terminal",
    "ps": "هډه"
  },
  "شرکت ترانسپورتی": {
    "fa": "شرکت ترانسپورتی",
    "en": "Transportation company",
    "ps": "ترانسپورټي شرکت"
  },
  "اسم شرکت": {
    "fa": "اسم شرکت",
    "en": "Company name",
    "ps": "د شرکت نوم"
  },
  "مسؤل شرکت": {
    "fa": "مسؤل شرکت",
    "en": "Company representative",
    "ps": "د شرکت مسؤول"
  },
  "شماره تماس شرکت": {
    "fa": "شماره تماس شرکت",
    "en": "Company phone",
    "ps": "د شرکت د اړیکې شمېره"
  },
  "آدرس شرکت": {
    "fa": "آدرس شرکت",
    "en": "Company address",
    "ps": "د شرکت پته"
  },
  "۴. مشخصات تخنیکی واسطه نقلیه": {
    "fa": "۴. مشخصات تخنیکی واسطه نقلیه",
    "en": "4. Vehicle details",
    "ps": "۴. د موټر معلومات"
  },
  "نمبر پلیت": {
    "fa": "نمبر پلیت",
    "en": "Plate number",
    "ps": "د پلیټ شمېره"
  },
  "محل صدور و نوعیت پلیت": {
    "fa": "محل صدور و نوعیت پلیت",
    "en": "Plate issue location and type",
    "ps": "د پلیټ د صدور ځای او ډول"
  },
  "نوعیت واسطه": {
    "fa": "نوعیت واسطه",
    "en": "Vehicle type",
    "ps": "د موټر ډول"
  },
  "مودل واسطه": {
    "fa": "مودل واسطه",
    "en": "Vehicle model",
    "ps": "د موټر ماډل"
  },
  "رنگ واسطه": {
    "fa": "رنگ واسطه",
    "en": "Vehicle color",
    "ps": "د موټر رنګ"
  },
  "ظرفیت (چوکی) / وزن": {
    "fa": "ظرفیت (چوکی) / وزن",
    "en": "Capacity (seats) / weight",
    "ps": "ظرفیت (څوکۍ) / وزن"
  },
  "نمبر شاسی واسطه": {
    "fa": "نمبر شاسی واسطه",
    "en": "Chassis number",
    "ps": "د شاسي شمېره"
  },
  "۵. تکنیشن و محل نصب": {
    "fa": "۵. تکنیشن و محل نصب",
    "en": "5. Technician and installation",
    "ps": "۵. تخنیکر او د نصب ځای"
  },
  "اسم تکنیشن / نصب‌کننده": {
    "fa": "اسم تکنیشن / نصب‌کننده",
    "en": "Technician / installer name",
    "ps": "د تخنیکر / نصاب نوم"
  },
  "قید سرعت واسطه (Multiplexer)": {
    "fa": "قید سرعت واسطه (Multiplexer)",
    "en": "Speed limiter (Multiplexer)",
    "ps": "د سرعت محدودوونکی (Multiplexer)"
  },
  "آدرس محل نصب آله": {
    "fa": "آدرس محل نصب آله",
    "en": "Installation address",
    "ps": "د آلې د نصب پته"
  },
  "در حال ایجاد فایل...": {
    "fa": "در حال ایجاد فایل...",
    "en": "Creating file…",
    "ps": "فایل جوړېږي…"
  },
  "در حال تهیه سند...": {
    "fa": "در حال تهیه سند...",
    "en": "Preparing document…",
    "ps": "سند چمتو کېږي…"
  },
  "دریافت فایل قرارداد (PDF)": {
    "fa": "دریافت فایل قرارداد (PDF)",
    "en": "Download contract (PDF)",
    "ps": "قرارداد ښکته کړئ (PDF)"
  },
  "خودکار / Automatic": {
    "fa": "خودکار / Automatic",
    "en": "Automatic",
    "ps": "په اتومات ډول"
  },
  "خطا در دانلود PDF: ": {
    "fa": "خطا در دانلود PDF: ",
    "en": "Could not download PDF: ",
    "ps": "PDF ښکته نه شو: "
  },
  "همه قراردادها / All contracts": {
    "fa": "همه قراردادها / All contracts",
    "en": "All contracts",
    "ps": "ټول قراردادونه"
  },
  "قرارداد جدید / New contract": {
    "fa": "قرارداد جدید / New contract",
    "en": "New contract",
    "ps": "نوی قرارداد"
  },
  "جستجوی مشتری و قرارداد / Search customer or contract": {
    "fa": "جستجوی مشتری و قرارداد / Search customer or contract",
    "en": "Search customer or contract",
    "ps": "پیرودونکی یا قرارداد ولټوئ"
  },
  "نام، تماس، تذکره، پلیت یا نمبر قرارداد": {
    "fa": "نام، تماس، تذکره، پلیت یا نمبر قرارداد",
    "en": "Name, phone, ID, plate or contract number",
    "ps": "نوم، اړیکه، تذکره، پلیټ یا د قرارداد شمېره"
  },
  "هر ویرایش یا تمدید با نمبر جدید ذخیره می‌شود. قرارداد قبلی محفوظ می‌ماند.": {
    "fa": "هر ویرایش یا تمدید با نمبر جدید ذخیره می‌شود. قرارداد قبلی محفوظ می‌ماند.",
    "en": "Each edit or renewal is saved under a new number. Previous contracts are preserved.",
    "ps": "هر سمون یا تمدید په نوې شمېره خوندي کېږي. پخواني قراردادونه ساتل کېږي."
  },
  "قرارداد": {
    "fa": "قرارداد",
    "en": "Contract",
    "ps": "قرارداد"
  },
  "مشتری": {
    "fa": "مشتری",
    "en": "Customer",
    "ps": "پیرودونکی"
  },
  "پلیت": {
    "fa": "پلیت",
    "en": "Plate",
    "ps": "پلیټ"
  },
  "آغاز / ختم": {
    "fa": "آغاز / ختم",
    "en": "Start / expiry",
    "ps": "پیل / پای"
  },
  "نوعیت": {
    "fa": "نوعیت",
    "en": "Type",
    "ps": "ډول"
  },
  "قرارداد قبلی": {
    "fa": "قرارداد قبلی",
    "en": "Previous contract",
    "ps": "پخوانی قرارداد"
  },
  "عملیات": {
    "fa": "عملیات",
    "en": "Actions",
    "ps": "کړنې"
  },
  "ویرایش": {
    "fa": "ویرایش",
    "en": "Edit",
    "ps": "سمون"
  },
  "تمدید": {
    "fa": "تمدید",
    "en": "Extend",
    "ps": "تمدید"
  },
  "جدید": {
    "fa": "جدید",
    "en": "New",
    "ps": "نوی"
  },
  "مشاهده": {
    "fa": "مشاهده",
    "en": "View",
    "ps": "لیدل"
  },
  "در حال بارگذاری...": {
    "fa": "در حال بارگذاری...",
    "en": "Loading…",
    "ps": "راپورته کېږي…"
  },
  "قراردادی یافت نشد.": {
    "fa": "قراردادی یافت نشد.",
    "en": "No contracts found.",
    "ps": "قرارداد ونه موندل شو."
  },
  "تازه‌سازی / Refresh": {
    "fa": "تازه‌سازی / Refresh",
    "en": "Refresh",
    "ps": "تازه کول"
  },
  "مشاهده قرارداد": {
    "fa": "مشاهده قرارداد",
    "en": "View contract",
    "ps": "قرارداد وګورئ"
  },
  "ویرایش به عنوان نسخه جدید": {
    "fa": "ویرایش به عنوان نسخه جدید",
    "en": "Edit as a new version",
    "ps": "د نوې نسخې په توګه سمون"
  },
  "تمدید قرارداد": {
    "fa": "تمدید قرارداد",
    "en": "Extend contract",
    "ps": "قرارداد تمدید کړئ"
  },
  "قرارداد جدید": {
    "fa": "قرارداد جدید",
    "en": "New contract",
    "ps": "نوی قرارداد"
  },
  "در حال ذخیره...": {
    "fa": "در حال ذخیره...",
    "en": "Saving…",
    "ps": "خوندي کېږي…"
  },
  "ذخیره قرارداد / Save contract": {
    "fa": "ذخیره قرارداد / Save contract",
    "en": "Save contract",
    "ps": "قرارداد خوندي کړئ"
  },
  "قبل از دریافت PDF قرارداد را ذخیره کنید.": {
    "fa": "قبل از دریافت PDF قرارداد را ذخیره کنید.",
    "en": "Save the contract before downloading or printing.",
    "ps": "تر ښکته کولو یا چاپ مخکې قرارداد خوندي کړئ."
  },
  "قرارداد ذخیره شد. نسخه‌های قبلی محفوظ است. / Saved; previous contracts are preserved.": {
    "fa": "قرارداد ذخیره شد. نسخه‌های قبلی محفوظ است. / Saved; previous contracts are preserved.",
    "en": "Contract saved. Previous versions are preserved.",
    "ps": "قرارداد خوندي شو. پخوانۍ نسخې ساتل شوې دي."
  },
  "نام مالک ضروری است.": {
    "fa": "نام مالک ضروری است.",
    "en": "Owner name is required.",
    "ps": "د مالک نوم اړین دی."
  },
  "تاریخ ختم باید بعد از تاریخ آغاز باشد.": {
    "fa": "تاریخ ختم باید بعد از تاریخ آغاز باشد.",
    "en": "Enter a valid expiry date after the start date.",
    "ps": "د پیل له نېټې وروسته د پای سمه نېټه ولیکئ."
  },
  "اتصال به دیتابیس تنظیم نشده است.": {
    "fa": "اتصال به دیتابیس تنظیم نشده است.",
    "en": "Database connection is not configured.",
    "ps": "د ډیټابیس اړیکه نه ده تنظیم شوې."
  },
  "زبان سند": {
    "fa": "زبان سند",
    "en": "Document language",
    "ps": "د سند ژبه"
  },
  "در حال چاپ...": {
    "fa": "در حال چاپ...",
    "en": "Preparing print…",
    "ps": "چاپ چمتو کېږي…"
  },
  "خطا در چاپ: ": {
    "fa": "خطا در چاپ: ",
    "en": "Could not print: ",
    "ps": "چاپ نه شو: "
  },
  "دریافت PDF": {
    "fa": "دریافت PDF",
    "en": "Download PDF",
    "ps": "PDF ښکته کړئ"
  }
};

export const contractUi = (language = "en") => (text) => messages[text]?.[language] || messages[text]?.en || financeUi(language)(installationText(text,language));
