import { serviceMonths } from '../lib/serviceMonths';
import React from 'react';
import { ContractRecord } from '../types';
import { EMPTY_CONTRACT_TEMPLATE } from '../data/defaultContract';
import { AfghanPanahLogo, EmblemLogo, MinistryLogo } from './Logos';
import { formatSolarHijri } from '../lib/solarHijri';

export interface ContractDocumentProps {
  contract?: ContractRecord;
  id?: string;
}

export const PROVIDER_OBLIGATIONS = [
  'نصب به موقع و درست آله ردیاب (G.P.S) و کتاوت، توسط تخنیکران مسلکی در واسطه نقلیه',
  'نصب، فعالسازی و آموزش استفاده از اپلیکیشن دستگاه (جی‌پی‌اس) برای مالک واسطه',
  'ثبت نمودن تمام مشخصات لازم در سیستم (G.P.S)',
  'فعال و اپدیت نگهداشتن آله ردیاب (G.P.S) ۲۴ ساعته',
  'ثبت نمودن مشخصات لازم جدید در صورت تغییر فعالیت، و تغییر مالکیت واسطه نقلیه',
  'همکاری لازم و موقعیت یابی در صورت مفقود شدن واسطه نقلیه',
  'ترمیم و حل مشکلات بعد از نصب دستگاه ردیاب (GPS) در وسایط نقلیه طور رایگان',
  'اگر در جریان ویا بر اثر نصب آله ردیاب (GPS) در واسطه نقلیه مشتری هر نوع عارضه رخ دهد شرکت مکلف به رفع عارضه یا پرداخت تاوان میباشد.',
  'اطلاع به موقع از بروز مشکلات تخنیکی دستگاه ردیاب به مشتری',
  'شرکت (جی‌پی‌اس) باید قبل از نصب دستگاه ردیاب (جی‌پی‌اس)، سیم‌کارت را راجستر و خدمات آن را فعال و داخل دستگاه ردیاب (جی‌پی‌اس)، قرار داده و بعد از آن دستگاه ردیاب (جی پی اس) را در واسطه نقلیه نصب نماید. هرگاه سیم‌کارت غیرفعال باشد، شرکت جی پی اس اجازه نصب دستگاه ردیاب (جی‌پی‌اس)، را ندارد.',
  'هرگاه سیم‌کارت دستگاه ردیاب (جی‌پی‌اس)، از سوی شبکه مخابراتی غیرفعال یا مسدود گردد، شرکت جی‌پی‌اس متعهد است در کوتاه‌ترین زمان آن را دوباره فعال یا سیم‌کارت جدید را اخذ و فعال نماید.',
  'ارائه خدمات به آن عده وسایط نقلیه که قبلاً دستگاه ردیاب (جی‌پی‌اس) به آن نصب بوده و قابلیت راجستر را دارا باشد.',
];

export const CLIENT_OBLIGATIONS = [
  { num: '1', text: 'مشتری باید قیمت و فیس خدمات شش ماه (GPS) را طور منظم و به موقع پرداخت نماید' },
  { num: '2', text: 'مشتری حق ندارد که دستگاه (G.P.S) را دستکاری ویا باز نماید در موقع ضرورت شرکت (G.P.S) را در جریان بگذارد، در صورت تخلف مجرم پنداشته میشود.' },
  { num: '3', text: 'مشتری باید بعداز نصب نمودن آله (G.P.S) در واسطه خویش، از فعال بودن آن در سیستم (G.P.S) اطمینان حاصل نماید.' },
  { num: '4', text: 'بعداز نصب نمودن آله (G.P.S) مشتری باید واسطه خویش را کاملاً بررسی نماید، بعداز حصول اطمینان، شرکت (G.P.S) مسؤلیت خرابی واسطه را ندارد.' },
  { num: '6', text: 'مالک واسطه نقلیه مکلف است تا واسطه نقلیه خویش را از طریق سیستم (GPS) طور دوامدار کنترول و نظارت نماید، در صورت غیر فعال شدن ویا بروز هرنوع مشکلات در آله ردیاب (GPS) با شرکت مربوطه در تماس شود، در صورت عدم همکاری ریاست خدمات تخنیکی ومصؤنیت را در جریان نماید.' },
  { num: '7', text: 'هرگاه مالک واسطه از خدمات شرکت (GPS) راضی نباشد، میتواند فورم تبدیلی خدمات (GPS) را از شعبات مربوطه وزارت اخذ و تکمیل نماید و با شرکت دیگر خدمات (GPS) را ادامه دهد.' },
  { num: '8', text: 'مشتر مکلف است تا از هرگونه تغییر فعالیت ترانسپورتی از یک شرکت به شرکت ترانسپورتی دیگر یا تغییر مالکیت (فروش واسطه) یا تغییر راننده، شرکت (G.P.S) را اطلاع دهد تا مشخصات آن در سیستم اصلاح و ثبت گردد.' },
  { num: '9', text: 'ارائه معلومات دقیق و موثق به شرکت (GPS) جهت ثبت آن در سیستم (GPS).' },
];

export const ContractDocument: React.FC<ContractDocumentProps> = ({
  contract = EMPTY_CONTRACT_TEMPLATE,
  id = 'contract-printable-document',
}) => {
  const d = contract?.contract_data || EMPTY_CONTRACT_TEMPLATE.contract_data;
  const isNew = contract.contract_type === 'new';

  return (
    <div
      id={id}
      dir="rtl"
      className="contract-document mx-auto select-text text-black"
      style={{
        width: '100%',
        maxWidth: '1120px',
        color: '#000000',
        fontFamily: "'Vazirmatn', Arial, sans-serif",
      }}
    >
      {/* ==================================================================== */}
      {/* PAGE 1: EXACT MATCH TO OFFICIAL TEMPLATE PAGE 1                      */}
      {/* ==================================================================== */}
      <div
        id="contract-page-1"
        className="contract-page relative bg-white p-3 sm:p-4 border-2 border-black shadow-lg mb-8 print:mb-0 print:shadow-none"
        style={{
          boxSizing: 'border-box',
          width: '100%',
        }}
      >
        {/* TOP HEADER: In RTL:
            1. Far Right: Afghan Panah GPS Logo
            2. Center: Title with exact colors
            3. Far Left: Ministry Seal & Islamic Emirate State Emblem */}
        <div className="flex h-[100px] items-center justify-between border-b-2 border-black pb-2 mb-1 px-5">
          {/* 1. RIGHT: Afghan Panah GPS Logo */}
          <div className="flex shrink-0 justify-start items-center">
            <AfghanPanahLogo height={56} />
          </div>

          {/* 2. CENTER: Calligraphic Title */}
          <div className="text-center flex-1 px-6">
            <h1 className="text-2xl sm:text-3xl md:text-[32px] font-black tracking-tight leading-tight m-0">
              <span className="text-black">افغان </span>
              <span className="text-[#e00613] font-black">پناه </span>
              <span className="text-black">د موټرو د ردیابی شرکت</span>
            </h1>
          </div>

          {/* 3. LEFT: Official Islamic Emirate Emblem + Ministry of Transport Logo */}
          <div className="flex shrink-0 items-center gap-2 justify-end">
            <EmblemLogo size={84} />
            <MinistryLogo size={88} />
          </div>
        </div>

        {/* GREEN BANNER: FORM TITLE & ANNEX */}
        <div
          className="flex items-center justify-between text-white font-black px-3 py-1 border-2 border-black mb-1.5 text-xs sm:text-sm"
          style={{ backgroundColor: '#15803d' }}
        >
          <div className="text-right font-black text-xs sm:text-sm whitespace-nowrap">
            ضمیمه شماره (۲)
          </div>
          <div className="flex-1 text-center font-black tracking-wide">
            فورم نصب دستگاه ردیاب جی پی اس (GPS) در وسایط نقلیه ترانسپورتی
          </div>
          {/* Spacer to keep center title mathematically centered */}
          <div className="text-left font-black text-xs sm:text-sm whitespace-nowrap opacity-0 select-none">
            ضمیمه شماره (۲)
          </div>
        </div>

        {/* SECTION 1: بخش (اول) مشخصات و معلومات قرارداد */}
        <div className="border-2 border-black mb-1.5 overflow-hidden">
          <div
            className="text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide"
            style={{ backgroundColor: '#0284c7' }}
          >
            بخش (اول) مشخصات و معلومات قرارداد
          </div>

          <table className="w-full border-collapse text-center text-[10.5px] sm:text-[11.5px] font-bold">
            <tbody>
              {/* Row 1: Headers */}
              <tr className="border-b-2 border-black font-bold bg-white">
                <td className="border-l-2 border-black p-1 w-[15%] font-black text-black">
                  نمبر مسلسل {contract.contract_number || ''}
                </td>
                <td className="border-l-2 border-black p-1 w-[12%] font-bold">
                  قرارداد جدید
                </td>
                <td className="border-l-2 border-black p-1 w-[12%] font-bold">
                  قرارداد تمدیدی
                </td>
                <td className="border-l-2 border-black p-1 w-[11%] font-bold">
                  شروع قرارداد
                </td>
                <td className="p-1 w-[50%] font-black" colSpan={3}>
                  پرداخت های مالی
                </td>
              </tr>

              {/* Row 2: Subheaders and Dates */}
              <tr className="border-b-2 border-black">
                <td className="border-l-2 border-black p-1 font-black bg-white">
                  تاریخ آغاز
                </td>
                <td className="border-l-2 border-black p-1 font-black text-black font-mono h-6">
                  {isNew ? formatSolarHijri(contract.starts_on) : ''}
                </td>
                <td className="border-l-2 border-black p-1 font-mono font-bold h-6">
                  {!isNew ? formatSolarHijri(contract.starts_on) : ''}
                </td>
                <td className="border-l-2 border-black p-1 font-black" rowSpan={2}>
                  {''}
                </td>
                <td className="border-l-2 border-black p-1 w-[18%] font-bold">
                  قیمت فی واحد دستگاه (GPS) به افغانی
                </td>
                <td className="border-l-2 border-black p-1 w-[16%] font-bold">
                  مبلغ فیس خدمات ردیابی {serviceMonths(contract)} ماه
                </td>
                <td className="p-1 w-[16%] font-black">
                  مجموع مصارف به افغانی
                </td>
              </tr>

              {/* Row 3: Values */}
              <tr className="h-7">
                <td className="border-l-2 border-black p-1 font-black bg-white">
                  تاریخ ختم
                </td>
                <td className="border-l-2 border-black p-1 font-black text-black font-mono">
                  {isNew ? formatSolarHijri(contract.expires_on) : ''}
                </td>
                <td className="border-l-2 border-black p-1 font-mono font-bold">
                  {!isNew ? formatSolarHijri(contract.expires_on) : ''}
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono text-sm">
                  {d.device_price || ''}
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono text-sm">
                  {d.service_fee || ''}
                </td>
                <td className="px-2 py-2 text-[10px]">
                  <div className="flex flex-col items-stretch gap-1 font-bold leading-relaxed">
                    <span>
                      به حروف ({d.total_amount_words || '                       '})
                    </span>
                    <span className="font-black border-t border-black pt-1 font-mono text-xs">
                      به عدد ({d.total_amount_number || '         '})
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 2: بخش (دوم) مشخصات آله ردیاب (G.P.S) */}
        <div className="border-2 border-black mb-1.5 overflow-hidden">
          <div
            className="text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide"
            style={{ backgroundColor: '#0284c7' }}
          >
            بخش (دوم) مشخصات آله ردیاب (G.P.S)
          </div>

          <table className="w-full border-collapse text-center text-[10px] sm:text-[11px] font-bold">
            <thead>
              <tr className="border-b-2 border-black font-black bg-white">
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[15%]">نمبر IMEI</th>
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[14%]">شماره سیم کارت آله (G.P.S)</th>
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[8%]">مدت گرانتی</th>
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[9%]">نوعیت آله</th>
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[10%]">نظارت وکنترول</th>
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[11%]">ساحه پوشش</th>
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[9%]">اتصال شبکه</th>
                <th rowSpan={2} className="border-l-2 border-black p-1 w-[9%]">دقت ردیابی</th>
                <th colSpan={2} className="p-1 w-[15%] border-b border-black">ردیابی از طریق مبایل</th>
              </tr>
              <tr className="border-b-2 border-black font-bold bg-white text-[9px]">
                <th className="border-l-2 border-black p-0.5">آنلاین از طریق (اپلکیشن)</th>
                <th className="p-0.5">آفلاین از طریق مسیج (SMS)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="h-8 sm:h-9">
                <td className="border-l-2 border-black p-1 font-black tracking-wider font-mono text-[11px]">
                  {d.imei || ''}
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono">
                  {d.sim_number || ''}
                </td>
                <td className="border-l-2 border-black p-1 font-black">
                  {'یو کال'}
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono">
                  {d.device_type || ''}
                </td>
                <td className="border-l-2 border-black p-1 font-bold">
                  {'24 ساعته'}
                </td>
                <td className="border-l-2 border-black p-1 font-bold">
                  {'سرتاسر کشور'}
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono">
                  {'4G/3G/2G'}
                </td>
                <td className="border-l-2 border-black p-1 font-bold">
                  {'کمتر از ۳ متر'}
                </td>
                <td className="border-l-2 border-black p-1 font-black">
                  {'✔'}
                </td>
                <td className="p-1 font-black">
                  {'✔'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 3: بخش (سوم) مشخصات مشتری */}
        <div className="border-2 border-black mb-1.5 overflow-hidden">
          <div
            className="text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide"
            style={{ backgroundColor: '#0284c7' }}
          >
            بخش (سوم) مشخصات مشتری
          </div>

          <table className="w-full border-collapse text-[10px] sm:text-[11px] font-bold">
            <thead>
              <tr className="border-b-2 border-black font-black text-center bg-white">
                <th colSpan={2} className="border-l-2 border-black p-1 w-[33%]">
                  مشخصات مالک واسطه
                </th>
                <th colSpan={2} className="border-l-2 border-black p-1 w-[33%]">
                  مشخصات راننده
                </th>
                <th colSpan={2} className="p-1 w-[34%]">
                  مشخصات شرکت ترانسپورتی
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1: Names */}
              <tr className="border-b border-black h-7">
                {/* Owner Name Label & Data */}
                <td className="border-l-2 border-black p-1 w-[13%] font-bold text-center text-slate-800 bg-slate-50/50">
                  اسم
                </td>
                <td className="border-l-2 border-black p-1 w-[20%] font-black text-center text-black">
                  {d.owner_name || ''}
                </td>

                {/* Driver Name Label & Data */}
                <td className="border-l-2 border-black p-1 w-[13%] font-bold text-center text-slate-800 bg-slate-50/50">
                  اسم
                </td>
                <td className="border-l-2 border-black p-1 w-[20%] font-black text-center text-black">
                  {d.driver_name || ''}
                </td>

                {/* Company Name Label & Data */}
                <td className="border-l-2 border-black p-1 w-[14%] font-bold text-center text-slate-800 bg-slate-50/50">
                  اسم شرکت
                </td>
                <td className="p-1 w-[20%] font-black text-center text-black">
                  {d.company_name || ''}
                </td>
              </tr>

              {/* Row 2: Phone / Contact / Company Head */}
              <tr className="border-b border-black h-7">
                {/* Owner Phone */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  شماره های تماس
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono text-center text-black">
                  {d.owner_phone || ''}
                </td>

                {/* Driver Phone */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  شماره های تماس
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono text-center text-black">
                  {d.driver_phone || ''}
                </td>

                {/* Company Head */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  اسم مسؤل شرکت
                </td>
                <td className="p-1 font-black text-center text-black">
                  {d.company_owner || ''}
                </td>
              </tr>

              {/* Row 3: NID / Route / Company Phone */}
              <tr className="border-b border-black h-7">
                {/* Owner NID */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  نمبرتذکره
                </td>
                <td className="border-l-2 border-black p-1 font-black font-mono text-center text-black">
                  {d.nid || ''}
                </td>

                {/* Driver Route */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  لین (خط سیر)
                </td>
                <td className="border-l-2 border-black p-1 font-black text-center text-black">
                  {d.driver_route || ''}
                </td>

                {/* Company Phone */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  شماره های تماس
                </td>
                <td className="p-1 font-black font-mono text-center text-black">
                  {d.company_phone || ''}
                </td>
              </tr>

              {/* Row 4: Address / Terminal / Address */}
              <tr className="h-7">
                {/* Owner Address */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  آدرس
                </td>
                <td className="border-l-2 border-black p-1 font-black text-center text-black">
                  {d.owner_address || ''}
                </td>

                {/* Driver Terminal */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  ترمینل/ هډه
                </td>
                <td className="border-l-2 border-black p-1 font-black text-center text-black">
                  {d.driver_terminal || ''}
                </td>

                {/* Company Address */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  آدرس
                </td>
                <td className="p-1 font-black text-center text-black">
                  {d.company_address || ''}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 4: بخش (چهارم) مشخصات تخنیکی واسطه نقلیه */}
        <div className="border-2 border-black overflow-hidden">
          <div
            className="text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide"
            style={{ backgroundColor: '#0284c7' }}
          >
            بخش (چهارم) مشخصات تخنیکی واسطه نقلیه
          </div>

          <table className="w-full border-collapse text-center text-[10px] sm:text-[11px] font-bold">
            <thead>
              <tr className="border-b-2 border-black font-black bg-white">
                <th className="border-l-2 border-black p-1 w-[12%]">نمبر پلیت واسطه</th>
                <th className="border-l-2 border-black p-1 w-[14%]">محل صدور و نوعیت پلیت</th>
                <th className="border-l-2 border-black p-1 w-[14%]">نوعیت واسطه</th>
                <th className="border-l-2 border-black p-1 w-[10%]">مودل واسطه</th>
                <th className="border-l-2 border-black p-1 w-[10%]">رنگ واسطه</th>
                <th className="border-l-2 border-black p-1 w-[18%]">
                  <div>ظرفیت (چوکی)</div>
                  <div>وزن مجموعی (تن)</div>
                </th>
                <th className="p-1 w-[22%]">نمبر شاسی واسطه</th>
              </tr>
            </thead>
            <tbody>
              <tr className="h-8 sm:h-9">
                <td className="border-l-2 border-black p-1.5 font-black font-mono text-base text-blue-950">
                  {d.plate_number || ''}
                </td>
                <td className="border-l-2 border-black p-1.5 font-black text-black">
                  {d.plate_issue || ''}
                </td>
                <td className="border-l-2 border-black p-1.5 font-black text-black">
                  {d.vehicle_type || ''}
                </td>
                <td className="border-l-2 border-black p-1.5 font-black font-mono text-black">
                  {d.vehicle_model || ''}
                </td>
                <td className="border-l-2 border-black p-1.5 font-black text-black">
                  {d.vehicle_color || ''}
                </td>
                <td className="border-l-2 border-black p-1.5 font-black text-black">
                  {d.capacity || ''}
                </td>
                <td className="p-1.5 font-black font-mono text-xs tracking-wider uppercase text-black">
                  {d.chassis_number || ''}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Screen separator between Page 1 and Page 2 (hidden during Print) */}
      <div className="no-print my-6 text-center relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t-2 border-dashed border-slate-300" />
        </div>
        <span className="relative bg-slate-200 text-slate-700 text-xs px-4 py-1 rounded-full font-bold shadow-sm">
          صفحه دوم قرارداد (مکلفیت‌ها و امضاها)
        </span>
      </div>

      {/* ==================================================================== */}
      {/* PAGE 2: EXACT MATCH TO OFFICIAL TEMPLATE PAGE 2                      */}
      {/* ==================================================================== */}
      <div
        id="contract-page-2"
        className="contract-page relative bg-white p-3 sm:p-4 border-2 border-black shadow-lg print:shadow-none"
        style={{
          boxSizing: 'border-box',
          width: '100%',
        }}
      >
        {/* SECTION 5: بخش (پنجم) مشخصات شرکت ارائیه دهنده خدمات ردیابی (G.P.S) */}
        <div className="border-2 border-black mb-1.5 overflow-hidden">
          <div
            className="text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide"
            style={{ backgroundColor: '#0284c7' }}
          >
            بخش (پنجم) مشخصات شرکت ارائیه دهنده خدمات ردیابی (G.P.S)
          </div>

          <table className="w-full border-collapse text-[10px] sm:text-[11px] font-bold">
            <thead>
              <tr className="border-b-2 border-black bg-white">
                <th
                  colSpan={2}
                  className="border-l-2 border-black p-1 text-center font-black text-black w-1/2"
                >
                  مشخصات قرارداد دهنده (نماینده/مسؤل) شرکت (G.P.S)
                </th>
                <th
                  colSpan={2}
                  className="p-1 text-center font-black text-black w-1/2"
                >
                  مشخصات تکنیشن/ نصب کننده آله(G.P.S)
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1: Name */}
              <tr className="border-b border-black">
                {/* Right Side: Provider Label */}
                <td className="border-l-2 border-black p-1 w-[18%] font-bold text-center text-slate-800 bg-slate-50/50">
                  اسم
                </td>
                {/* Right Side: Provider Writing/Data */}
                <td className="border-l-2 border-black p-1 w-[32%] font-black text-center text-black">
                  {d.provider_name || ''}
                </td>

                {/* Left Side: Technician Label */}
                <td className="border-l-2 border-black p-1 w-[28%] font-bold text-center text-slate-800 bg-slate-50/50">
                  اسم
                </td>
                {/* Left Side: Technician Writing/Data */}
                <td className="p-1 w-[22%] font-black text-center text-black">
                  {d.technician_name || ''}
                </td>
              </tr>

              {/* Row 2: Signature / Speed limiter */}
              <tr className="border-b border-black">
                {/* Right Side: Provider Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  امضأ
                </td>
                {/* Right Side: Provider Writing/Sign */}
                <td className="border-l-2 border-black p-1 h-8 text-center">
                  <span className="italic text-slate-400 font-serif text-[10px]">[محل امضا]</span>
                </td>

                {/* Left Side: Technician Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  آیا سرعت واسطه توسط آله (Multiplexer) قید گردید؟
                </td>
                {/* Left Side: Technician Writing/Data */}
                <td className="p-1 font-black text-center text-blue-900">
                  {d.is_speed_multiplexer_installed || ''}
                </td>
              </tr>

              {/* Row 3: Date / App activation */}
              <tr className="border-b border-black">
                {/* Right Side: Provider Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  تاریخ
                </td>
                {/* Right Side: Provider Writing/Data */}
                <td className="border-l-2 border-black p-1 font-black font-mono text-center text-black">
                  {d.provider_date || ''}
                </td>

                {/* Left Side: Technician Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight">
                  آیا برای مالک واسطه موبایل اپلیکیشن فعال گردید؟
                </td>
                {/* Left Side: Technician Writing/Data */}
                <td className="p-1 font-black text-center text-emerald-800">
                  {d.is_app_activated || ''}
                </td>
              </tr>

              {/* Row 4: Stamp / Tech Signature & Date */}
              <tr className="border-b border-black">
                {/* Right Side: Provider Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  مهر/ تاپه
                </td>
                {/* Right Side: Provider Stamp */}
                <td className="border-l-2 border-black p-1 h-9 text-center">
                  <span className="italic text-slate-400 text-[10px]">[محل مهر شرکت]</span>
                </td>

                {/* Left Side: Technician Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  امضأ و تاریخ
                </td>
                {/* Left Side: Technician Writing/Sign */}
                <td className="p-1 font-black font-mono text-center text-black">
                  {d.technician_date || ''}
                </td>
              </tr>

              {/* Row 5: Company Phone / Tech Stamp */}
              <tr className="border-b border-black">
                {/* Right Side: Provider Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px]">
                  شماره تماس شرکت
                </td>
                {/* Right Side: Provider Writing/Data */}
                <td className="border-l-2 border-black p-1 font-black font-mono text-center text-black text-[10px]">
                  {d.provider_phone || ''}
                </td>

                {/* Left Side: Technician Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  مهر/ تاپه
                </td>
                {/* Left Side: Technician Stamp */}
                <td className="p-1 h-9 text-center">
                  <span className="italic text-slate-400 text-[10px]">[محل مهر تخنیکر]</span>
                </td>
              </tr>

              {/* Row 6: Address / Install Location */}
              <tr>
                {/* Right Side: Provider Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px]">
                  آدرس دفتر (ولایت مربوطه)
                </td>
                {/* Right Side: Provider Writing/Data */}
                <td className="border-l-2 border-black p-1 font-black text-center text-black">
                  {d.provider_address || ''}
                </td>

                {/* Left Side: Technician Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px]">
                  آدرس (نصب GPS)
                </td>
                {/* Left Side: Technician Writing/Data */}
                <td className="p-1 font-black text-center text-black">
                  {d.install_address || ''}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 6: بخش(ششم) ریاست/آمریت/مدیریت خدمات تخنیکی و مصؤنیت وزارت ترانسپورت و هوانوردی */}
        <div className="border-2 border-black mb-1.5 overflow-hidden">
          <div
            className="text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide"
            style={{ backgroundColor: '#0284c7' }}
          >
            بخش (ششم) ریاست/آمریت/مدیریت خدمات تخنیکی و مصؤنیت وزارت ترانسپورت و هوانوردی
          </div>

          <table className="w-full border-collapse text-[10px] sm:text-[11px] font-bold">
            <thead>
              <tr className="border-b-2 border-black bg-white">
                <th
                  colSpan={2}
                  className="border-l-2 border-black p-1 text-center font-black text-black w-1/2"
                >
                  مشخصات مسؤل بررسی کننده نصب آله (G.P.S)
                </th>
                <th
                  colSpan={2}
                  className="p-1 text-center font-black text-black w-1/2"
                >
                  مشخصات شخص تائید کننده در سیستم (G.P.S)
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1: Inspector Name / Approver Name & Role */}
              <tr className="border-b border-black">
                {/* Right Side: Label */}
                <td className="border-l-2 border-black p-1 w-[18%] font-bold text-center text-slate-800 bg-slate-50/50">
                  اسم
                </td>
                {/* Right Side: Data */}
                <td className="border-l-2 border-black p-1 w-[32%] font-black text-center text-black">
                  {''}
                </td>

                {/* Left Side: Label */}
                <td className="border-l-2 border-black p-1 w-[22%] font-bold text-center text-slate-800 bg-slate-50/50">
                  اسم و وظیفه
                </td>
                {/* Left Side: Data */}
                <td className="p-1 w-[28%] font-black text-center text-black">
                  {''}
                </td>
              </tr>

              {/* Row 2: Inspector Role / Approver Date */}
              <tr className="border-b border-black">
                {/* Right Side: Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  وظیفه
                </td>
                {/* Right Side: Data */}
                <td className="border-l-2 border-black p-1 font-black text-center text-black">
                  {''}
                </td>

                {/* Left Side: Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  تاریخ
                </td>
                {/* Left Side: Data */}
                <td className="p-1 font-black font-mono text-center text-black">
                  {''}
                </td>
              </tr>

              {/* Row 3: Inspector Date / Approver Signature */}
              <tr className="border-b border-black">
                {/* Right Side: Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  تاریخ
                </td>
                {/* Right Side: Data */}
                <td className="border-l-2 border-black p-1 font-black font-mono text-center text-black">
                  {''}
                </td>

                {/* Left Side: Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  امضأ
                </td>
                {/* Left Side: Sign */}
                <td className="p-1 h-8 text-center">
                  
                </td>
              </tr>

              {/* Row 4: Inspector Signature / Approver Stamp */}
              <tr>
                {/* Right Side: Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  امضأ
                </td>
                {/* Right Side: Sign */}
                <td className="border-l-2 border-black p-1 h-9 text-center">
                  
                </td>

                {/* Left Side: Label */}
                <td className="border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50">
                  مهر/ تاپه
                </td>
                {/* Left Side: Stamp */}
                <td className="p-1 h-9 text-center">
                  
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 7: بخش(هفتم) مکلفیت ها */}
        <div className="border-2 border-black overflow-hidden">
          <div
            className="text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide"
            style={{ backgroundColor: '#0284c7' }}
          >
            بخش(هفتم) مکلفیت ها
          </div>

          <div className="grid grid-cols-2 divide-x-2 divide-x-reverse divide-black font-bold">
            {/* Right Column: Provider Obligations (12 Articles) */}
            <div>
              <div
                className="text-black font-black p-1 text-center border-b-2 border-black text-[10px]"
                style={{ backgroundColor: '#86efac' }}
              >
                مکلفیت های شرکت ارائه دهنده خدمات ردیابی (G.P.S)، که به صورت رایگان عرضه می نماید
              </div>
              <div className="p-2 font-bold" style={{ fontSize: '9px', lineHeight: '17px', display: 'grid', rowGap: '5px', fontFamily: 'Tahoma, Arial, sans-serif' }}>
                {PROVIDER_OBLIGATIONS.map((item, index) => (
                  <div key={index} className="flex items-start gap-1 text-justify" style={{ breakInside: 'avoid', minHeight: '17px', ...(index === 3 ? { fontSize: '8.5px', whiteSpace: 'nowrap' } : {}) }}>
                    <span className="font-black text-black shrink-0">-{index + 1}</span>
                    <span className="font-bold text-black">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Left Column: Owner & Driver Obligations (Articles from official PDF) */}
            <div>
              <div
                className="text-black font-black p-1 text-center border-b-2 border-black text-[10px]"
                style={{ backgroundColor: '#86efac' }}
              >
                مکلفیت های مالک و راننده واسطه
              </div>
              <div className="p-2 font-bold" style={{ fontSize: '9px', lineHeight: '17px', display: 'grid', rowGap: '5px', fontFamily: 'Tahoma, Arial, sans-serif' }}>
                {CLIENT_OBLIGATIONS.map((item, index) => (
                  <div key={index} className="flex items-start gap-1 text-justify" style={{ breakInside: 'avoid', minHeight: '17px', marginBottom: index === 2 ? '6px' : undefined }}>
                    <span className="font-black text-black shrink-0">-{item.num}</span>
                    <span className="font-bold text-black">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContractDocument;
