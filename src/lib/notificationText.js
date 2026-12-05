const labels = {
  en: {
    title: 'Notifications', expired: 'Contract expired', empty: 'No expired contracts.',
    count: 'expired contracts', viewAll: 'View all notifications', loading: 'Loading notifications…', retry: 'Retry',
    contract: 'Contract number', expiry: 'Expired on', owner: 'Vehicle owner', ownerPhone: 'Owner phone number',
    driver: 'Driver', driverPhone: 'Driver phone number', company: 'Transportation company',
    companyPhone: 'Company phone number', extend: 'Extend Contract',
  },
  fa: {
    title: 'اعلان‌ها', expired: 'قرارداد منقضی شده', empty: 'قرارداد منقضی‌شده‌ای وجود ندارد.',
    count: 'قرارداد منقضی‌شده', viewAll: 'مشاهده همه اعلان‌ها', loading: 'بارگذاری اعلان‌ها…', retry: 'تلاش دوباره',
    contract: 'نمبر قرارداد', expiry: 'تاریخ ختم', owner: 'مالک واسطه', ownerPhone: 'شماره تماس مالک',
    driver: 'راننده', driverPhone: 'شماره تماس راننده', company: 'شرکت ترانسپورتی',
    companyPhone: 'شماره تماس شرکت', extend: 'تمدید قرارداد',
  },
  ps: {
    title: 'خبرتیاوې', expired: 'تړون پای ته رسېدلی', empty: 'پای ته رسېدلي تړونونه نشته.',
    count: 'پای ته رسېدلي تړونونه', viewAll: 'ټولې خبرتیاوې وګورئ', loading: 'خبرتیاوې بارېږي…', retry: 'بیا هڅه وکړئ',
    contract: 'د تړون شمېره', expiry: 'د پای نېټه', owner: 'د موټر مالک', ownerPhone: 'د مالک د ټیلیفون شمېره',
    driver: 'چلوونکی', driverPhone: 'د چلوونکي د ټیلیفون شمېره', company: 'ترانسپورټي شرکت',
    companyPhone: 'د شرکت د ټیلیفون شمېره', extend: 'تړون تمدید کړئ',
  },
}

export const notificationText = language => labels[language] || labels.en
