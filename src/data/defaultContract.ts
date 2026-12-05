import { ContractRecord } from '../types';

export const EMPTY_CONTRACT_TEMPLATE: ContractRecord = {
  contract_number: '',
  contract_type: 'new',
  starts_on: '',
  expires_on: '',
  contract_data: {
    contract_number: '',
    contract_type: 'new',
    starts_on: '',
    expires_on: '',
    contract_start_status: '',

    // Financials
    device_price: '',
    service_fee: '',
    total_amount_words: '',
    total_amount_number: '',

    // Section 2
    imei: '',
    sim_number: '',
    warranty: '',
    device_type: '',
    monitoring_hours: '',
    coverage_area: '',
    network_connection: '',
    tracking_accuracy: '',
    app_tracking_online: false,
    sms_tracking_offline: false,

    // Section 3
    owner_name: '',
    owner_phone: '',
    nid: '',
    owner_address: '',

    driver_name: '',
    driver_phone: '',
    driver_route: '',
    driver_terminal: '',

    company_name: '',
    company_owner: '',
    company_phone: '',
    company_address: '',

    // Section 4
    plate_number: '',
    plate_issue: '',
    vehicle_type: '',
    vehicle_model: '',
    vehicle_color: '',
    capacity: '',
    chassis_number: '',

    // Section 5
    provider_name: '',
    provider_phone: '',
    provider_address: '',
    provider_date: '',

    technician_name: '',
    is_speed_multiplexer_installed: '',
    is_app_activated: '',
    technician_date: '',
    install_address: '',

    // Section 6
    inspector_name: '',
    inspector_role: '',
    inspector_date: '',
    system_approver_name: '',
    system_approver_date: '',
  },
};

export const EXACT_SAMPLE_CONTRACT: ContractRecord = {
  contract_number: 'AP001076',
  contract_type: 'new',
  starts_on: '2026-09-01',
  expires_on: '2027-09-01',
  contract_data: {
    contract_number: 'AP001076',
    contract_type: 'new',
    starts_on: '2026-09-01',
    expires_on: '2027-09-01',
    contract_start_status: '',

    // Financials
    device_price: '3,000',
    service_fee: '2,400',
    total_amount_words: 'پنج هزار چهار صد ',
    total_amount_number: '5400',

    // Section 2
    imei: '861327082608014',
    sim_number: '93703971379',
    warranty: 'یو کال',
    device_type: 'FMC920',
    monitoring_hours: '24 ساعته',
    coverage_area: 'سرتاسر کشور',
    network_connection: '4G/3G/2G',
    tracking_accuracy: 'کمتر از ۳ متر',
    app_tracking_online: true,
    sms_tracking_offline: true,

    // Section 3
    owner_name: 'گلاخان',
    owner_phone: '0767032381',
    nid: '1400-0400-09218',
    owner_address: 'کابل',

    driver_name: 'گلاخان',
    driver_phone: '0767032381',
    driver_route: 'چهار سمت',
    driver_terminal: 'پلچرخی',

    company_name: 'شرکت ترانسپورتی اصلاح',
    company_owner: 'مجیب',
    company_phone: '0766810022',
    company_address: 'کابل پلچرخی',

    // Section 4
    plate_number: '28887',
    plate_issue: 'بس کابل',
    vehicle_type: 'هایس جاپانی',
    vehicle_model: '2014',
    vehicle_color: 'سفید',
    capacity: '15 نفری',
    chassis_number: 'JTGJX02P8E0053744',

    // Section 5
    provider_name: 'منیژه',
    provider_phone: '0711146222 - 0711145222',
    provider_address: '',
    provider_date: '1/9/2026',

    technician_name: 'نورالله',
    is_speed_multiplexer_installed: 'بلی نصب شد',
    is_app_activated: '',
    technician_date: '1/9/2026',
    install_address: 'کابل',

    // Section 6
    inspector_name: '',
    inspector_role: '',
    inspector_date: '',
    system_approver_name: '',
    system_approver_date: '',
  },
};

