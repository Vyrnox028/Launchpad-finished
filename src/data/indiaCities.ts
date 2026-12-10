import { IndiaCity } from '../types/launchpad';

export interface IndiaStateMeta {
  name: string;
  type: 'state' | 'ut';
}

export const ALL_INDIA_STATES_AND_UTS: IndiaStateMeta[] = [
  { name: 'Andhra Pradesh', type: 'state' },
  { name: 'Arunachal Pradesh', type: 'state' },
  { name: 'Assam', type: 'state' },
  { name: 'Bihar', type: 'state' },
  { name: 'Chhattisgarh', type: 'state' },
  { name: 'Goa', type: 'state' },
  { name: 'Gujarat', type: 'state' },
  { name: 'Haryana', type: 'state' },
  { name: 'Himachal Pradesh', type: 'state' },
  { name: 'Jharkhand', type: 'state' },
  { name: 'Karnataka', type: 'state' },
  { name: 'Kerala', type: 'state' },
  { name: 'Madhya Pradesh', type: 'state' },
  { name: 'Maharashtra', type: 'state' },
  { name: 'Manipur', type: 'state' },
  { name: 'Meghalaya', type: 'state' },
  { name: 'Mizoram', type: 'state' },
  { name: 'Nagaland', type: 'state' },
  { name: 'Odisha', type: 'state' },
  { name: 'Punjab', type: 'state' },
  { name: 'Rajasthan', type: 'state' },
  { name: 'Sikkim', type: 'state' },
  { name: 'Tamil Nadu', type: 'state' },
  { name: 'Telangana', type: 'state' },
  { name: 'Tripura', type: 'state' },
  { name: 'Uttar Pradesh', type: 'state' },
  { name: 'Uttarakhand', type: 'state' },
  { name: 'West Bengal', type: 'state' },
  { name: 'Andaman and Nicobar Islands', type: 'ut' },
  { name: 'Chandigarh', type: 'ut' },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', type: 'ut' },
  { name: 'Delhi', type: 'ut' },
  { name: 'Jammu and Kashmir', type: 'ut' },
  { name: 'Ladakh', type: 'ut' },
  { name: 'Lakshadweep', type: 'ut' },
  { name: 'Puducherry', type: 'ut' },
];

type RawCityRow = [
  name: string,
  state: string,
  district: string,
  stateType: 'state' | 'ut',
  lat: number,
  lng: number,
];

// Open-licensed India districts, cities & towns catalog (Census of India / OSM public coordinates)
const RAW_INDIA_CITIES: RawCityRow[] = [
  // Andhra Pradesh
  ['Visakhapatnam', 'Andhra Pradesh', 'Visakhapatnam', 'state', 17.6868, 83.2185],
  ['Vijayawada', 'Andhra Pradesh', 'NTR', 'state', 16.5062, 80.648],
  ['Guntur', 'Andhra Pradesh', 'Guntur', 'state', 16.3067, 80.4365],
  ['Tirupati', 'Andhra Pradesh', 'Tirupati', 'state', 13.6288, 79.4192],
  ['Kakinada', 'Andhra Pradesh', 'Kakinada', 'state', 16.9891, 82.2475],
  ['Rajahmundry', 'Andhra Pradesh', 'East Godavari', 'state', 17.0005, 81.804],
  ['Nellore', 'Andhra Pradesh', 'SPSR Nellore', 'state', 14.4426, 79.9865],
  ['Kurnool', 'Andhra Pradesh', 'Kurnool', 'state', 15.8281, 78.0373],
  ['Anantapur', 'Andhra Pradesh', 'Anantapur', 'state', 14.6819, 77.6006],
  ['Kadapa', 'Andhra Pradesh', 'YSR Kadapa', 'state', 14.4673, 78.8242],
  ['Eluru', 'Andhra Pradesh', 'Eluru', 'state', 16.7107, 81.0952],
  ['Ongole', 'Andhra Pradesh', 'Prakasam', 'state', 15.5057, 80.0499],
  ['Vizianagaram', 'Andhra Pradesh', 'Vizianagaram', 'state', 18.1067, 83.3956],
  ['Srikakulam', 'Andhra Pradesh', 'Srikakulam', 'state', 18.2949, 83.8938],
  ['Chittoor', 'Andhra Pradesh', 'Chittoor', 'state', 13.2172, 79.1003],
  ['Machilipatnam', 'Andhra Pradesh', 'Krishna', 'state', 16.1875, 81.1389],
  ['Bhimavaram', 'Andhra Pradesh', 'West Godavari', 'state', 16.5449, 81.5212],
  ['Tenali', 'Andhra Pradesh', 'Guntur', 'state', 16.2428, 80.64],
  ['Amaravati', 'Andhra Pradesh', 'Guntur', 'state', 16.5131, 80.5165],
  ['Nandyal', 'Andhra Pradesh', 'Nandyal', 'state', 15.4786, 78.4836],
  ['Proddatur', 'Andhra Pradesh', 'YSR Kadapa', 'state', 14.7502, 78.5481],
  ['Tadepalligudem', 'Andhra Pradesh', 'West Godavari', 'state', 16.8146, 81.5271],
  ['Adoni', 'Andhra Pradesh', 'Kurnool', 'state', 15.6279, 77.275],
  ['Madanapalle', 'Andhra Pradesh', 'Annamayya', 'state', 13.5503, 78.5029],
  ['Amalapuram', 'Andhra Pradesh', 'Konaseema', 'state', 16.5775, 82.0061],
  ['Narasaraopet', 'Andhra Pradesh', 'Palnadu', 'state', 16.2348, 80.0545],
  ['Puttaparthi', 'Andhra Pradesh', 'Sri Sathya Sai', 'state', 14.1652, 77.8117],
  ['Anakapalli', 'Andhra Pradesh', 'Anakapalli', 'state', 17.6913, 83.0039],
  ['Bapatla', 'Andhra Pradesh', 'Bapatla', 'state', 15.9044, 80.4675],
  ['Parvathipuram', 'Andhra Pradesh', 'Parvathipuram Manyam', 'state', 18.7833, 83.4267],

  // Arunachal Pradesh
  ['Itanagar', 'Arunachal Pradesh', 'Papum Pare', 'state', 27.0844, 93.6053],
  ['Naharlagun', 'Arunachal Pradesh', 'Papum Pare', 'state', 27.1049, 93.6948],
  ['Pasighat', 'Arunachal Pradesh', 'East Siang', 'state', 28.066, 95.3263],
  ['Tawang', 'Arunachal Pradesh', 'Tawang', 'state', 27.5861, 91.8594],
  ['Ziro', 'Arunachal Pradesh', 'Lower Subansiri', 'state', 27.5949, 93.8323],
  ['Bomdila', 'Arunachal Pradesh', 'West Kameng', 'state', 27.2645, 92.4159],
  ['Tezu', 'Arunachal Pradesh', 'Lohit', 'state', 27.9167, 96.1667],
  ['Along (Aalo)', 'Arunachal Pradesh', 'West Siang', 'state', 28.1667, 94.8],
  ['Roing', 'Arunachal Pradesh', 'Lower Dibang Valley', 'state', 28.1419, 95.8358],
  ['Namsai', 'Arunachal Pradesh', 'Namsai', 'state', 27.674, 95.8758],
  ['Seppa', 'Arunachal Pradesh', 'East Kameng', 'state', 27.3627, 93.0442],
  ['Daporijo', 'Arunachal Pradesh', 'Upper Subansiri', 'state', 27.9889, 94.222],
  ['Changlang', 'Arunachal Pradesh', 'Changlang', 'state', 27.1434, 95.7445],
  ['Khonsa', 'Arunachal Pradesh', 'Tirap', 'state', 27.0181, 95.5686],
  ['Anini', 'Arunachal Pradesh', 'Dibang Valley', 'state', 28.798, 95.902],

  // Assam
  ['Guwahati', 'Assam', 'Kamrup Metropolitan', 'state', 26.1445, 91.7362],
  ['Silchar', 'Assam', 'Cachar', 'state', 24.8333, 92.7789],
  ['Dibrugarh', 'Assam', 'Dibrugarh', 'state', 27.4728, 94.912],
  ['Jorhat', 'Assam', 'Jorhat', 'state', 26.7509, 94.2037],
  ['Nagaon', 'Assam', 'Nagaon', 'state', 26.348, 92.684],
  ['Tinsukia', 'Assam', 'Tinsukia', 'state', 27.4886, 95.3558],
  ['Tezpur', 'Assam', 'Sonitpur', 'state', 26.6528, 92.7926],
  ['Bongaigaon', 'Assam', 'Bongaigaon', 'state', 26.4831, 90.5535],
  ['Dhubri', 'Assam', 'Dhubri', 'state', 26.0207, 89.9743],
  ['Diphu', 'Assam', 'Karbi Anglong', 'state', 25.8442, 93.4319],
  ['North Lakhimpur', 'Assam', 'Lakhimpur', 'state', 27.236, 94.1046],
  ['Karimganj', 'Assam', 'Karimganj', 'state', 24.8691, 92.3578],
  ['Sivasagar', 'Assam', 'Sivasagar', 'state', 26.9826, 94.6425],
  ['Goalpara', 'Assam', 'Goalpara', 'state', 26.1641, 90.6252],
  ['Barpeta', 'Assam', 'Barpeta', 'state', 26.3229, 91.0063],
  ['Golaghat', 'Assam', 'Golaghat', 'state', 26.5239, 93.9623],
  ['Haflong', 'Assam', 'Dima Hasao', 'state', 25.1667, 93.0167],
  ['Kokrajhar', 'Assam', 'Kokrajhar', 'state', 26.4015, 90.2667],
  ['Nalbari', 'Assam', 'Nalbari', 'state', 26.4446, 91.4411],
  ['Mangaldoi', 'Assam', 'Darrang', 'state', 26.4333, 92.0333],
  ['Dhemaji', 'Assam', 'Dhemaji', 'state', 27.4793, 94.5608],
  ['Hailakandi', 'Assam', 'Hailakandi', 'state', 24.6828, 92.5646],
  ['Morigaon', 'Assam', 'Morigaon', 'state', 26.2528, 92.3407],
  ['Majuli', 'Assam', 'Majuli', 'state', 26.9539, 94.167],

  // Bihar
  ['Patna', 'Bihar', 'Patna', 'state', 25.5941, 85.1376],
  ['Gaya', 'Bihar', 'Gaya', 'state', 24.7914, 85.0002],
  ['Bhagalpur', 'Bihar', 'Bhagalpur', 'state', 25.2425, 86.9842],
  ['Muzaffarpur', 'Bihar', 'Muzaffarpur', 'state', 26.1209, 85.3647],
  ['Darbhanga', 'Bihar', 'Darbhanga', 'state', 26.1542, 85.8918],
  ['Purnia', 'Bihar', 'Purnia', 'state', 25.7771, 87.4753],
  ['Arrah', 'Bihar', 'Bhojpur', 'state', 25.5541, 84.6634],
  ['Begusarai', 'Bihar', 'Begusarai', 'state', 25.4182, 86.1272],
  ['Katihar', 'Bihar', 'Katihar', 'state', 25.5394, 87.5678],
  ['Munger', 'Bihar', 'Munger', 'state', 25.3708, 86.4734],
  ['Chhapra', 'Bihar', 'Saran', 'state', 25.7796, 84.7499],
  ['Saharsa', 'Bihar', 'Saharsa', 'state', 25.8835, 86.6006],
  ['Sasaram', 'Bihar', 'Rohtas', 'state', 24.948, 84.0312],
  ['Hajipur', 'Bihar', 'Vaishali', 'state', 25.6892, 85.2094],
  ['Dehri', 'Bihar', 'Rohtas', 'state', 24.9062, 84.1817],
  ['Siwan', 'Bihar', 'Siwan', 'state', 26.2196, 84.3567],
  ['Motihari', 'Bihar', 'East Champaran', 'state', 26.647, 84.9089],
  ['Nawada', 'Bihar', 'Nawada', 'state', 24.8869, 85.5435],
  ['Bettiah', 'Bihar', 'West Champaran', 'state', 26.8027, 84.5159],
  ['Buxar', 'Bihar', 'Buxar', 'state', 25.5647, 83.9777],
  ['Kishanganj', 'Bihar', 'Kishanganj', 'state', 26.1031, 87.9447],
  ['Sitamarhi', 'Bihar', 'Sitamarhi', 'state', 26.5948, 85.4908],
  ['Jamalpur', 'Bihar', 'Munger', 'state', 25.3125, 86.4911],
  ['Jehanabad', 'Bihar', 'Jehanabad', 'state', 25.2123, 84.9873],
  ['Aurangabad (Bihar)', 'Bihar', 'Aurangabad', 'state', 24.7521, 84.3742],
  ['Samastipur', 'Bihar', 'Samastipur', 'state', 25.8626, 85.781],
  ['Madhubani', 'Bihar', 'Madhubani', 'state', 26.3483, 86.0712],
  ['Nalanda', 'Bihar', 'Nalanda', 'state', 25.1367, 85.4437],
  ['Rajgir', 'Bihar', 'Nalanda', 'state', 25.0269, 85.4211],
  ['Bihta', 'Bihar', 'Patna', 'state', 25.5522, 84.8698],
  ['Gopalganj', 'Bihar', 'Gopalganj', 'state', 26.467, 84.4424],
  ['Supaul', 'Bihar', 'Supaul', 'state', 26.1228, 86.605],

  // Chhattisgarh
  ['Raipur', 'Chhattisgarh', 'Raipur', 'state', 21.2514, 81.6296],
  ['Bhilai', 'Chhattisgarh', 'Durg', 'state', 21.1938, 81.3509],
  ['Bilaspur', 'Chhattisgarh', 'Bilaspur', 'state', 22.0797, 82.1409],
  ['Korba', 'Chhattisgarh', 'Korba', 'state', 22.3595, 82.7501],
  ['Durg', 'Chhattisgarh', 'Durg', 'state', 21.1904, 81.2849],
  ['Rajnandgaon', 'Chhattisgarh', 'Rajnandgaon', 'state', 21.0977, 81.0286],
  ['Raigarh', 'Chhattisgarh', 'Raigarh', 'state', 21.8974, 83.395],
  ['Jagdalpur', 'Chhattisgarh', 'Bastar', 'state', 19.0748, 82.0085],
  ['Ambikapur', 'Chhattisgarh', 'Surguja', 'state', 23.1186, 83.1956],
  ['Dhamtari', 'Chhattisgarh', 'Dhamtari', 'state', 20.7072, 81.5482],
  ['Mahasamund', 'Chhattisgarh', 'Mahasamund', 'state', 21.108, 82.0992],
  ['Janjgir', 'Chhattisgarh', 'Janjgir-Champa', 'state', 22.0119, 82.5754],
  ['Kanker', 'Chhattisgarh', 'Kanker', 'state', 20.2719, 81.4911],
  ['Dantewada', 'Chhattisgarh', 'Dantewada', 'state', 18.8986, 81.3509],
  ['Kawardha', 'Chhattisgarh', 'Kabirdham', 'state', 22.0112, 81.2335],
  ['Nava Raipur', 'Chhattisgarh', 'Raipur', 'state', 21.1643, 81.7755],

  // Goa
  ['Panaji', 'Goa', 'North Goa', 'state', 15.4909, 73.8278],
  ['Margao', 'Goa', 'South Goa', 'state', 15.2832, 73.9862],
  ['Vasco da Gama', 'Goa', 'South Goa', 'state', 15.3982, 73.8113],
  ['Mapusa', 'Goa', 'North Goa', 'state', 15.5937, 73.8142],
  ['Ponda', 'Goa', 'North Goa', 'state', 15.4027, 74.0079],
  ['Porvorim', 'Goa', 'North Goa', 'state', 15.5349, 73.8286],
  ['Calangute', 'Goa', 'North Goa', 'state', 15.544, 73.7554],
  ['Canacona', 'Goa', 'South Goa', 'state', 15.0167, 74.05],

  // Gujarat
  ['Ahmedabad', 'Gujarat', 'Ahmedabad', 'state', 23.0225, 72.5714],
  ['Surat', 'Gujarat', 'Surat', 'state', 21.1702, 72.8311],
  ['Vadodara', 'Gujarat', 'Vadodara', 'state', 22.3072, 73.1812],
  ['Rajkot', 'Gujarat', 'Rajkot', 'state', 22.3039, 70.8022],
  ['Bhavnagar', 'Gujarat', 'Bhavnagar', 'state', 21.7645, 72.1519],
  ['Jamnagar', 'Gujarat', 'Jamnagar', 'state', 22.4707, 70.0577],
  ['Gandhinagar', 'Gujarat', 'Gandhinagar', 'state', 23.2156, 72.6369],
  ['Junagadh', 'Gujarat', 'Junagadh', 'state', 21.5222, 70.4579],
  ['Anand', 'Gujarat', 'Anand', 'state', 22.5645, 72.9289],
  ['Navsari', 'Gujarat', 'Navsari', 'state', 20.9467, 72.952],
  ['Morbi', 'Gujarat', 'Morbi', 'state', 22.8173, 70.8377],
  ['Nadiad', 'Gujarat', 'Kheda', 'state', 22.6916, 72.8634],
  ['Surendranagar', 'Gujarat', 'Surendranagar', 'state', 22.7284, 71.637],
  ['Bharuch', 'Gujarat', 'Bharuch', 'state', 21.7051, 72.9959],
  ['Mehsana', 'Gujarat', 'Mehsana', 'state', 23.588, 72.3693],
  ['Bhuj', 'Gujarat', 'Kutch', 'state', 23.242, 69.6669],
  ['Porbandar', 'Gujarat', 'Porbandar', 'state', 21.6417, 69.6293],
  ['Palanpur', 'Gujarat', 'Banaskantha', 'state', 24.1724, 72.4346],
  ['Valsad', 'Gujarat', 'Valsad', 'state', 20.5992, 72.9342],
  ['Vapi', 'Gujarat', 'Valsad', 'state', 20.3893, 72.9106],
  ['Gondal', 'Gujarat', 'Rajkot', 'state', 21.9612, 70.7939],
  ['Veraval', 'Gujarat', 'Gir Somnath', 'state', 20.9077, 70.3679],
  ['Godhra', 'Gujarat', 'Panchmahal', 'state', 22.7788, 73.6143],
  ['Patan', 'Gujarat', 'Patan', 'state', 23.8493, 72.1266],
  ['Dahod', 'Gujarat', 'Dahod', 'state', 22.837, 74.2531],
  ['Botad', 'Gujarat', 'Botad', 'state', 22.1722, 71.6636],
  ['Amreli', 'Gujarat', 'Amreli', 'state', 21.6015, 71.2204],
  ['GIFT City', 'Gujarat', 'Gandhinagar', 'state', 23.1604, 72.6836],
  ['Ankleshwar', 'Gujarat', 'Bharuch', 'state', 21.6264, 73.0152],
  ['Gandhidham', 'Gujarat', 'Kutch', 'state', 23.0753, 70.1337],
  ['Vallabh Vidyanagar', 'Gujarat', 'Anand', 'state', 22.5484, 72.9277],

  // Haryana
  ['Gurugram', 'Haryana', 'Gurugram', 'state', 28.4595, 77.0266],
  ['Faridabad', 'Haryana', 'Faridabad', 'state', 28.4089, 77.3178],
  ['Panipat', 'Haryana', 'Panipat', 'state', 29.3909, 76.9635],
  ['Ambala', 'Haryana', 'Ambala', 'state', 30.3782, 76.7767],
  ['Yamunanagar', 'Haryana', 'Yamunanagar', 'state', 30.129, 77.2674],
  ['Rohtak', 'Haryana', 'Rohtak', 'state', 28.8955, 76.6066],
  ['Hisar', 'Haryana', 'Hisar', 'state', 29.1492, 75.7217],
  ['Karnal', 'Haryana', 'Karnal', 'state', 29.6857, 76.9905],
  ['Sonipat', 'Haryana', 'Sonipat', 'state', 28.9931, 77.0151],
  ['Panchkula', 'Haryana', 'Panchkula', 'state', 30.6942, 76.8606],
  ['Bhiwani', 'Haryana', 'Bhiwani', 'state', 28.7975, 76.1322],
  ['Sirsa', 'Haryana', 'Sirsa', 'state', 29.5349, 75.0289],
  ['Bahadurgarh', 'Haryana', 'Jhajjar', 'state', 28.6929, 76.9355],
  ['Jind', 'Haryana', 'Jind', 'state', 29.3159, 76.3145],
  ['Thanesar (Kurukshetra)', 'Haryana', 'Kurukshetra', 'state', 29.9695, 76.8783],
  ['Kaithal', 'Haryana', 'Kaithal', 'state', 29.8015, 76.3996],
  ['Rewari', 'Haryana', 'Rewari', 'state', 28.198, 76.619],
  ['Palwal', 'Haryana', 'Palwal', 'state', 28.1487, 77.332],
  ['Fatehabad', 'Haryana', 'Fatehabad', 'state', 29.5152, 75.4557],
  ['Jhajjar', 'Haryana', 'Jhajjar', 'state', 28.6063, 76.6565],
  ['Narnaul', 'Haryana', 'Mahendragarh', 'state', 28.0448, 76.1083],
  ['Manesar', 'Haryana', 'Gurugram', 'state', 28.3598, 76.9423],

  // Himachal Pradesh
  ['Shimla', 'Himachal Pradesh', 'Shimla', 'state', 31.1048, 77.1734],
  ['Dharamshala', 'Himachal Pradesh', 'Kangra', 'state', 32.219, 76.3234],
  ['Mandi', 'Himachal Pradesh', 'Mandi', 'state', 31.7088, 76.932],
  ['Solan', 'Himachal Pradesh', 'Solan', 'state', 30.9045, 77.0967],
  ['Hamirpur (HP)', 'Himachal Pradesh', 'Hamirpur', 'state', 31.6862, 76.5213],
  ['Una', 'Himachal Pradesh', 'Una', 'state', 31.4685, 76.2708],
  ['Kullu', 'Himachal Pradesh', 'Kullu', 'state', 31.9579, 77.1095],
  ['Manali', 'Himachal Pradesh', 'Kullu', 'state', 32.2432, 77.1892],
  ['Baddi', 'Himachal Pradesh', 'Solan', 'state', 30.9578, 76.7914],
  ['Nahan', 'Himachal Pradesh', 'Sirmaur', 'state', 30.5596, 77.2955],
  ['Chamba', 'Himachal Pradesh', 'Chamba', 'state', 32.5534, 76.1258],
  ['Bilaspur (HP)', 'Himachal Pradesh', 'Bilaspur', 'state', 31.33, 76.76],
  ['Palampur', 'Himachal Pradesh', 'Kangra', 'state', 32.1109, 76.5363],
  ['Kinnaur (Reckong Peo)', 'Himachal Pradesh', 'Kinnaur', 'state', 31.5396, 78.2719],
  ['Keylong', 'Himachal Pradesh', 'Lahaul and Spiti', 'state', 32.571, 77.032],

  // Jharkhand
  ['Ranchi', 'Jharkhand', 'Ranchi', 'state', 23.3441, 85.3096],
  ['Jamshedpur', 'Jharkhand', 'East Singhbhum', 'state', 22.8046, 86.2029],
  ['Dhanbad', 'Jharkhand', 'Dhanbad', 'state', 23.7957, 86.4304],
  ['Bokaro Steel City', 'Jharkhand', 'Bokaro', 'state', 23.6693, 86.1511],
  ['Deoghar', 'Jharkhand', 'Deoghar', 'state', 24.4828, 86.6958],
  ['Hazaribagh', 'Jharkhand', 'Hazaribagh', 'state', 23.9925, 85.3637],
  ['Giridih', 'Jharkhand', 'Giridih', 'state', 24.1912, 86.2994],
  ['Ramgarh', 'Jharkhand', 'Ramgarh', 'state', 23.6332, 85.5149],
  ['Dumka', 'Jharkhand', 'Dumka', 'state', 24.2676, 87.2485],
  ['Chaibasa', 'Jharkhand', 'West Singhbhum', 'state', 22.5562, 85.8056],
  ['Phusro', 'Jharkhand', 'Bokaro', 'state', 23.7634, 85.9739],
  ['Medininagar (Daltonganj)', 'Jharkhand', 'Palamu', 'state', 24.0341, 84.0695],
  ['Chirkunda', 'Jharkhand', 'Dhanbad', 'state', 23.7478, 86.7869],
  ['Sahibganj', 'Jharkhand', 'Sahibganj', 'state', 25.2422, 87.6458],
  ['Godda', 'Jharkhand', 'Godda', 'state', 24.8286, 87.2134],
  ['Gumla', 'Jharkhand', 'Gumla', 'state', 23.0439, 84.5389],
  ['Koderma', 'Jharkhand', 'Koderma', 'state', 24.4682, 85.5936],
  ['Lohardaga', 'Jharkhand', 'Lohardaga', 'state', 23.4335, 84.6828],
  ['Sindri', 'Jharkhand', 'Dhanbad', 'state', 23.6545, 86.4737],

  // Karnataka
  ['Bengaluru', 'Karnataka', 'Bengaluru Urban', 'state', 12.9716, 77.5946],
  ['Mysuru', 'Karnataka', 'Mysuru', 'state', 12.2958, 76.6394],
  ['Hubballi', 'Karnataka', 'Dharwad', 'state', 15.3647, 75.124],
  ['Dharwad', 'Karnataka', 'Dharwad', 'state', 15.4589, 75.0078],
  ['Mangaluru', 'Karnataka', 'Dakshina Kannada', 'state', 12.9141, 74.856],
  ['Belagavi', 'Karnataka', 'Belagavi', 'state', 15.8497, 74.4977],
  ['Kalaburagi', 'Karnataka', 'Kalaburagi', 'state', 17.3297, 76.8343],
  ['Davanagere', 'Karnataka', 'Davanagere', 'state', 14.4644, 75.9218],
  ['Ballari', 'Karnataka', 'Ballari', 'state', 15.1394, 76.9214],
  ['Vijayapura', 'Karnataka', 'Vijayapura', 'state', 16.8302, 75.71],
  ['Shivamogga', 'Karnataka', 'Shivamogga', 'state', 13.9299, 75.5681],
  ['Tumakuru', 'Karnataka', 'Tumakuru', 'state', 13.3379, 77.1173],
  ['Raichur', 'Karnataka', 'Raichur', 'state', 16.212, 77.3439],
  ['Bidar', 'Karnataka', 'Bidar', 'state', 17.9104, 77.5199],
  ['Hospet (Vijayanagara)', 'Karnataka', 'Vijayanagara', 'state', 15.2689, 76.3909],
  ['Udupi', 'Karnataka', 'Udupi', 'state', 13.3409, 74.7421],
  ['Manipal', 'Karnataka', 'Udupi', 'state', 13.3525, 74.7868],
  ['Hassan', 'Karnataka', 'Hassan', 'state', 13.0072, 76.0962],
  ['Mandya', 'Karnataka', 'Mandya', 'state', 12.5218, 76.8951],
  ['Chikkamagaluru', 'Karnataka', 'Chikkamagaluru', 'state', 13.3161, 75.772],
  ['Kolar', 'Karnataka', 'Kolar', 'state', 13.1362, 78.1291],
  ['Chitradurga', 'Karnataka', 'Chitradurga', 'state', 14.2251, 76.398],
  ['Gadag', 'Karnataka', 'Gadag', 'state', 15.4319, 75.6352],
  ['Bagalkot', 'Karnataka', 'Bagalkot', 'state', 16.1691, 75.6615],
  ['Karwar', 'Karnataka', 'Uttara Kannada', 'state', 14.8136, 74.1297],
  ['Madikeri', 'Karnataka', 'Kodagu', 'state', 12.4244, 75.7382],
  ['Koppal', 'Karnataka', 'Koppal', 'state', 15.3479, 76.1548],
  ['Yadgir', 'Karnataka', 'Yadgir', 'state', 16.7702, 77.1376],
  ['Chamarajanagar', 'Karnataka', 'Chamarajanagar', 'state', 11.9261, 76.9437],
  ['Ramanagara', 'Karnataka', 'Ramanagara', 'state', 12.7209, 77.2799],
  ['Chikkaballapur', 'Karnataka', 'Chikkaballapur', 'state', 13.4355, 77.7315],
  ['Haveri', 'Karnataka', 'Haveri', 'state', 14.7951, 75.3991],
  ['Surathkal', 'Karnataka', 'Dakshina Kannada', 'state', 13.0094, 74.7937],

  // Kerala
  ['Kochi', 'Kerala', 'Ernakulam', 'state', 9.9312, 76.2673],
  ['Thiruvananthapuram', 'Kerala', 'Thiruvananthapuram', 'state', 8.5241, 76.9366],
  ['Kozhikode', 'Kerala', 'Kozhikode', 'state', 11.2588, 75.7804],
  ['Thrissur', 'Kerala', 'Thrissur', 'state', 10.5276, 76.2144],
  ['Kollam', 'Kerala', 'Kollam', 'state', 8.8932, 76.6141],
  ['Kannur', 'Kerala', 'Kannur', 'state', 11.8745, 75.3704],
  ['Alappuzha', 'Kerala', 'Alappuzha', 'state', 9.4981, 76.3388],
  ['Kottayam', 'Kerala', 'Kottayam', 'state', 9.5916, 76.5222],
  ['Palakkad', 'Kerala', 'Palakkad', 'state', 10.7867, 76.6548],
  ['Malappuram', 'Kerala', 'Malappuram', 'state', 11.051, 76.0711],
  ['Kasaragod', 'Kerala', 'Kasaragod', 'state', 12.4996, 74.9869],
  ['Pathanamthitta', 'Kerala', 'Pathanamthitta', 'state', 9.2648, 76.787],
  ['Idukki (Painavu)', 'Kerala', 'Idukki', 'state', 9.8495, 76.9412],
  ['Kalpetta', 'Kerala', 'Wayanad', 'state', 11.6103, 76.083],
  ['Kalamassery', 'Kerala', 'Ernakulam', 'state', 10.0554, 76.322],
  ['Thalassery', 'Kerala', 'Kannur', 'state', 11.7491, 75.489],
  ['Tirur', 'Kerala', 'Malappuram', 'state', 10.9167, 75.9245],
  ['Munnar', 'Kerala', 'Idukki', 'state', 10.0889, 77.0595],

  // Madhya Pradesh
  ['Indore', 'Madhya Pradesh', 'Indore', 'state', 22.7196, 75.8577],
  ['Bhopal', 'Madhya Pradesh', 'Bhopal', 'state', 23.2599, 77.4126],
  ['Jabalpur', 'Madhya Pradesh', 'Jabalpur', 'state', 23.1815, 79.9864],
  ['Gwalior', 'Madhya Pradesh', 'Gwalior', 'state', 26.2183, 78.1828],
  ['Ujjain', 'Madhya Pradesh', 'Ujjain', 'state', 23.1765, 75.7885],
  ['Sagar', 'Madhya Pradesh', 'Sagar', 'state', 23.8388, 78.7378],
  ['Dewas', 'Madhya Pradesh', 'Dewas', 'state', 22.9676, 76.0534],
  ['Satna', 'Madhya Pradesh', 'Satna', 'state', 24.6005, 80.8322],
  ['Ratlam', 'Madhya Pradesh', 'Ratlam', 'state', 23.3315, 75.0367],
  ['Rewa', 'Madhya Pradesh', 'Rewa', 'state', 24.5362, 81.3037],
  ['Katni', 'Madhya Pradesh', 'Katni', 'state', 23.8343, 80.3894],
  ['Singrauli', 'Madhya Pradesh', 'Singrauli', 'state', 24.1992, 82.6754],
  ['Burhanpur', 'Madhya Pradesh', 'Burhanpur', 'state', 21.3104, 76.2291],
  ['Khandwa', 'Madhya Pradesh', 'Khandwa', 'state', 21.8314, 76.3498],
  ['Morena', 'Madhya Pradesh', 'Morena', 'state', 26.4947, 77.994],
  ['Bhind', 'Madhya Pradesh', 'Bhind', 'state', 26.5649, 78.7873],
  ['Chhindwara', 'Madhya Pradesh', 'Chhindwara', 'state', 22.0574, 78.9382],
  ['Guna', 'Madhya Pradesh', 'Guna', 'state', 24.647, 77.3114],
  ['Shivpuri', 'Madhya Pradesh', 'Shivpuri', 'state', 25.4234, 77.6612],
  ['Vidisha', 'Madhya Pradesh', 'Vidisha', 'state', 23.5251, 77.8081],
  ['Chhatarpur', 'Madhya Pradesh', 'Chhatarpur', 'state', 24.9178, 79.591],
  ['Damoh', 'Madhya Pradesh', 'Damoh', 'state', 23.8323, 79.4422],
  ['Mandsaur', 'Madhya Pradesh', 'Mandsaur', 'state', 24.0718, 75.0699],
  ['Khargone', 'Madhya Pradesh', 'Khargone', 'state', 21.8245, 75.6102],
  ['Neemuch', 'Madhya Pradesh', 'Neemuch', 'state', 24.4716, 74.8726],
  ['Hoshangabad (Narmadapuram)', 'Madhya Pradesh', 'Narmadapuram', 'state', 22.747, 77.727],
  ['Itarsi', 'Madhya Pradesh', 'Narmadapuram', 'state', 22.6143, 77.7623],
  ['Sehore', 'Madhya Pradesh', 'Sehore', 'state', 23.203, 77.0844],
  ['Betul', 'Madhya Pradesh', 'Betul', 'state', 21.901, 77.8961],
  ['Seoni', 'Madhya Pradesh', 'Seoni', 'state', 22.0869, 79.5435],
  ['Datia', 'Madhya Pradesh', 'Datia', 'state', 25.67, 78.46],
  ['Shahdol', 'Madhya Pradesh', 'Shahdol', 'state', 23.2974, 81.3612],
  ['Balaghat', 'Madhya Pradesh', 'Balaghat', 'state', 21.8129, 80.1838],
  ['Dhar', 'Madhya Pradesh', 'Dhar', 'state', 22.5937, 75.3029],
  ['Pithampur', 'Madhya Pradesh', 'Dhar', 'state', 22.6095, 75.6967],
  ['Mandla', 'Madhya Pradesh', 'Mandla', 'state', 22.5988, 80.3712],
  ['Tikamgarh', 'Madhya Pradesh', 'Tikamgarh', 'state', 24.7453, 78.8312],
  ['Raisen', 'Madhya Pradesh', 'Raisen', 'state', 23.3315, 77.7824],

  // Maharashtra
  ['Mumbai', 'Maharashtra', 'Mumbai', 'state', 19.076, 72.8777],
  ['Pune', 'Maharashtra', 'Pune', 'state', 18.5204, 73.8567],
  ['Nagpur', 'Maharashtra', 'Nagpur', 'state', 21.1458, 79.0882],
  ['Thane', 'Maharashtra', 'Thane', 'state', 19.2183, 72.9781],
  ['Navi Mumbai', 'Maharashtra', 'Thane', 'state', 19.033, 73.0297],
  ['Nashik', 'Maharashtra', 'Nashik', 'state', 19.9975, 73.7898],
  ['Chhatrapati Sambhajinagar', 'Maharashtra', 'Chhatrapati Sambhajinagar', 'state', 19.8762, 75.3433],
  ['Solapur', 'Maharashtra', 'Solapur', 'state', 17.6599, 75.9064],
  ['Kolhapur', 'Maharashtra', 'Kolhapur', 'state', 16.705, 74.2433],
  ['Amravati', 'Maharashtra', 'Amravati', 'state', 20.932, 77.7523],
  ['Nanded', 'Maharashtra', 'Nanded', 'state', 19.1383, 77.321],
  ['Sangli', 'Maharashtra', 'Sangli', 'state', 16.8524, 74.5815],
  ['Jalgaon', 'Maharashtra', 'Jalgaon', 'state', 21.0077, 75.5626],
  ['Akola', 'Maharashtra', 'Akola', 'state', 20.7002, 77.0082],
  ['Latur', 'Maharashtra', 'Latur', 'state', 18.4088, 76.5604],
  ['Dhule', 'Maharashtra', 'Dhule', 'state', 20.9042, 74.7749],
  ['Ahmednagar', 'Maharashtra', 'Ahilyanagar', 'state', 19.0948, 74.748],
  ['Chandrapur', 'Maharashtra', 'Chandrapur', 'state', 19.9615, 79.2961],
  ['Parbhani', 'Maharashtra', 'Parbhani', 'state', 19.2608, 76.7748],
  ['Jalna', 'Maharashtra', 'Jalna', 'state', 19.8347, 75.8816],
  ['Bhusawal', 'Maharashtra', 'Jalgaon', 'state', 21.0418, 75.7879],
  ['Panvel', 'Maharashtra', 'Raigad', 'state', 18.9894, 73.1175],
  ['Satara', 'Maharashtra', 'Satara', 'state', 17.6805, 74.0183],
  ['Beed', 'Maharashtra', 'Beed', 'state', 18.9891, 75.7601],
  ['Yavatmal', 'Maharashtra', 'Yavatmal', 'state', 20.3888, 78.1204],
  ['Gondia', 'Maharashtra', 'Gondia', 'state', 21.4624, 80.221],
  ['Wardha', 'Maharashtra', 'Wardha', 'state', 20.7453, 78.6022],
  ['Ratnagiri', 'Maharashtra', 'Ratnagiri', 'state', 16.9902, 73.312],
  ['Baramati', 'Maharashtra', 'Pune', 'state', 18.1519, 74.5768],
  ['Pimpri-Chinchwad', 'Maharashtra', 'Pune', 'state', 18.6298, 73.7997],
  ['Kalyan-Dombivli', 'Maharashtra', 'Thane', 'state', 19.2403, 73.1305],
  ['Vasai-Virar', 'Maharashtra', 'Palghar', 'state', 19.3919, 72.8397],
  ['Palghar', 'Maharashtra', 'Palghar', 'state', 19.6936, 72.7655],
  ['Alibag', 'Maharashtra', 'Raigad', 'state', 18.6414, 72.8722],
  ['Sindhudurg (Oros)', 'Maharashtra', 'Sindhudurg', 'state', 16.1035, 73.7115],
  ['Osmanabad (Dharashiv)', 'Maharashtra', 'Dharashiv', 'state', 18.1861, 76.0419],
  ['Bhandara', 'Maharashtra', 'Bhandara', 'state', 21.1777, 79.657],
  ['Washim', 'Maharashtra', 'Washim', 'state', 20.1119, 77.1319],
  ['Buldhana', 'Maharashtra', 'Buldhana', 'state', 20.5292, 76.1842],
  ['Hingoli', 'Maharashtra', 'Hingoli', 'state', 19.7174, 77.1494],
  ['Gadchiroli', 'Maharashtra', 'Gadchiroli', 'state', 20.1849, 80.0033],
  ['Nandurbar', 'Maharashtra', 'Nandurbar', 'state', 21.3709, 74.2409],
  ['Ichalkaranji', 'Maharashtra', 'Kolhapur', 'state', 16.6912, 74.4606],
  ['Lonavala', 'Maharashtra', 'Pune', 'state', 18.7557, 73.4091],

  // Manipur
  ['Imphal', 'Manipur', 'Imphal West', 'state', 24.817, 93.9368],
  ['Thoubal', 'Manipur', 'Thoubal', 'state', 24.634, 94.0102],
  ['Bishnupur (Manipur)', 'Manipur', 'Bishnupur', 'state', 24.6079, 93.7764],
  ['Churachandpur', 'Manipur', 'Churachandpur', 'state', 24.3333, 93.6833],
  ['Ukhrul', 'Manipur', 'Ukhrul', 'state', 25.0968, 94.3617],
  ['Senapati', 'Manipur', 'Senapati', 'state', 25.2747, 94.0225],
  ['Kakching', 'Manipur', 'Kakching', 'state', 24.4981, 93.9806],
  ['Moreh', 'Manipur', 'Tengnoupal', 'state', 24.2528, 94.3008],
  ['Tamenglong', 'Manipur', 'Tamenglong', 'state', 24.9896, 93.5015],

  // Meghalaya
  ['Shillong', 'Meghalaya', 'East Khasi Hills', 'state', 25.5788, 91.8933],
  ['Tura', 'Meghalaya', 'West Garo Hills', 'state', 25.5142, 90.2024],
  ['Jowai', 'Meghalaya', 'West Jaintia Hills', 'state', 25.4467, 92.2089],
  ['Nongstoin', 'Meghalaya', 'West Khasi Hills', 'state', 25.517, 91.266],
  ['Williamnagar', 'Meghalaya', 'East Garo Hills', 'state', 25.505, 90.616],
  ['Nongpoh', 'Meghalaya', 'Ri-Bhoi', 'state', 25.9023, 91.877],
  ['Baghmara', 'Meghalaya', 'South Garo Hills', 'state', 25.1972, 90.6353],

  // Mizoram
  ['Aizawl', 'Mizoram', 'Aizawl', 'state', 23.7271, 92.7176],
  ['Lunglei', 'Mizoram', 'Lunglei', 'state', 22.8856, 92.7478],
  ['Champhai', 'Mizoram', 'Champhai', 'state', 23.4566, 93.3282],
  ['Serchhip', 'Mizoram', 'Serchhip', 'state', 23.3417, 92.8508],
  ['Kolasib', 'Mizoram', 'Kolasib', 'state', 24.2248, 92.6777],
  ['Lawngtlai', 'Mizoram', 'Lawngtlai', 'state', 22.528, 92.893],
  ['Saiha (Siaha)', 'Mizoram', 'Siaha', 'state', 22.4897, 92.9794],
  ['Mamit', 'Mizoram', 'Mamit', 'state', 23.9293, 92.4906],

  // Nagaland
  ['Kohima', 'Nagaland', 'Kohima', 'state', 25.6751, 94.1086],
  ['Dimapur', 'Nagaland', 'Dimapur', 'state', 25.9091, 93.7266],
  ['Mokokchung', 'Nagaland', 'Mokokchung', 'state', 26.3228, 94.5135],
  ['Tuensang', 'Nagaland', 'Tuensang', 'state', 26.267, 94.824],
  ['Wokha', 'Nagaland', 'Wokha', 'state', 26.0977, 94.2591],
  ['Zunheboto', 'Nagaland', 'Zunheboto', 'state', 26.0086, 94.525],
  ['Mon', 'Nagaland', 'Mon', 'state', 26.727, 95.039],
  ['Phek', 'Nagaland', 'Phek', 'state', 25.6667, 94.4667],
  ['Chumoukedima', 'Nagaland', 'Chumoukedima', 'state', 25.7997, 93.7885],

  // Odisha
  ['Bhubaneswar', 'Odisha', 'Khordha', 'state', 20.2961, 85.8245],
  ['Cuttack', 'Odisha', 'Cuttack', 'state', 20.4625, 85.883],
  ['Rourkela', 'Odisha', 'Sundargarh', 'state', 22.2604, 84.8536],
  ['Berhampur', 'Odisha', 'Ganjam', 'state', 19.315, 84.7941],
  ['Sambalpur', 'Odisha', 'Sambalpur', 'state', 21.4669, 83.9812],
  ['Puri', 'Odisha', 'Puri', 'state', 19.8135, 85.8312],
  ['Balasore', 'Odisha', 'Balasore', 'state', 21.4934, 86.9135],
  ['Bhadrak', 'Odisha', 'Bhadrak', 'state', 21.0574, 86.5015],
  ['Baripada', 'Odisha', 'Mayurbhanj', 'state', 21.9317, 86.7376],
  ['Jharsuguda', 'Odisha', 'Jharsuguda', 'state', 21.8554, 84.0062],
  ['Jeypore', 'Odisha', 'Koraput', 'state', 18.8563, 82.5716],
  ['Angul', 'Odisha', 'Angul', 'state', 20.8442, 85.1511],
  ['Dhenkanal', 'Odisha', 'Dhenkanal', 'state', 20.6505, 85.598],
  ['Bargarh', 'Odisha', 'Bargarh', 'state', 21.335, 83.6189],
  ['Rayagada', 'Odisha', 'Rayagada', 'state', 19.1712, 83.4163],
  ['Bhawanipatna', 'Odisha', 'Kalahandi', 'state', 19.9072, 83.1649],
  ['Balangir', 'Odisha', 'Balangir', 'state', 20.7011, 83.4846],
  ['Paradip', 'Odisha', 'Jagatsinghpur', 'state', 20.3166, 86.6114],
  ['Kendujhar', 'Odisha', 'Kendujhar', 'state', 21.6289, 85.5817],
  ['Kendrapara', 'Odisha', 'Kendrapara', 'state', 20.501, 86.422],
  ['Jajpur', 'Odisha', 'Jajpur', 'state', 20.8378, 86.3377],
  ['Koraput', 'Odisha', 'Koraput', 'state', 18.8135, 82.7123],
  ['Phulbani', 'Odisha', 'Kandhamal', 'state', 20.4718, 84.2341],

  // Punjab
  ['Ludhiana', 'Punjab', 'Ludhiana', 'state', 30.901, 75.8573],
  ['Amritsar', 'Punjab', 'Amritsar', 'state', 31.634, 74.8723],
  ['Jalandhar', 'Punjab', 'Jalandhar', 'state', 31.326, 75.5762],
  ['Patiala', 'Punjab', 'Patiala', 'state', 30.3398, 76.3869],
  ['Bathinda', 'Punjab', 'Bathinda', 'state', 30.211, 74.9455],
  ['Mohali (SAS Nagar)', 'Punjab', 'SAS Nagar', 'state', 30.7046, 76.7179],
  ['Hoshiarpur', 'Punjab', 'Hoshiarpur', 'state', 31.5143, 75.9115],
  ['Pathankot', 'Punjab', 'Pathankot', 'state', 32.2643, 75.6421],
  ['Moga', 'Punjab', 'Moga', 'state', 30.823, 75.1734],
  ['Abohar', 'Punjab', 'Fazilka', 'state', 30.1453, 74.1993],
  ['Batala', 'Punjab', 'Gurdaspur', 'state', 31.8186, 75.2028],
  ['Phagwara', 'Punjab', 'Kapurthala', 'state', 31.224, 75.7708],
  ['Kapurthala', 'Punjab', 'Kapurthala', 'state', 31.3801, 75.38],
  ['Sangrur', 'Punjab', 'Sangrur', 'state', 30.2458, 75.8421],
  ['Barnala', 'Punjab', 'Barnala', 'state', 30.3819, 75.5468],
  ['Firozpur', 'Punjab', 'Firozpur', 'state', 30.9257, 74.6131],
  ['Faridkot', 'Punjab', 'Faridkot', 'state', 30.6774, 74.7539],
  ['Rupnagar (Ropar)', 'Punjab', 'Rupnagar', 'state', 30.9661, 76.5231],
  ['Mansa', 'Punjab', 'Mansa', 'state', 29.9985, 75.4017],
  ['Khanna', 'Punjab', 'Ludhiana', 'state', 30.7056, 76.2222],
  ['Muktsar', 'Punjab', 'Sri Muktsar Sahib', 'state', 30.4762, 74.5122],
  ['Gurdaspur', 'Punjab', 'Gurdaspur', 'state', 32.0419, 75.4053],
  ['Zirakpur', 'Punjab', 'SAS Nagar', 'state', 30.6425, 76.8173],

  // Rajasthan
  ['Jaipur', 'Rajasthan', 'Jaipur', 'state', 26.9124, 75.7873],
  ['Jodhpur', 'Rajasthan', 'Jodhpur', 'state', 26.2389, 73.0243],
  ['Kota', 'Rajasthan', 'Kota', 'state', 25.2138, 75.8648],
  ['Bikaner', 'Rajasthan', 'Bikaner', 'state', 28.0229, 73.3119],
  ['Ajmer', 'Rajasthan', 'Ajmer', 'state', 26.4499, 74.6399],
  ['Udaipur', 'Rajasthan', 'Udaipur', 'state', 24.5854, 73.7125],
  ['Bhilwara', 'Rajasthan', 'Bhilwara', 'state', 25.3407, 74.6313],
  ['Alwar', 'Rajasthan', 'Alwar', 'state', 27.553, 76.6346],
  ['Bharatpur', 'Rajasthan', 'Bharatpur', 'state', 27.2152, 77.503],
  ['Sikar', 'Rajasthan', 'Sikar', 'state', 27.6094, 75.1398],
  ['Pali', 'Rajasthan', 'Pali', 'state', 25.7711, 73.3234],
  ['Sri Ganganagar', 'Rajasthan', 'Sri Ganganagar', 'state', 29.9038, 73.8772],
  ['Hanumangarh', 'Rajasthan', 'Hanumangarh', 'state', 29.5815, 74.3294],
  ['Pilani', 'Rajasthan', 'Jhunjhunu', 'state', 28.367, 75.6042],
  ['Jhunjhunu', 'Rajasthan', 'Jhunjhunu', 'state', 28.1289, 75.3995],
  ['Bhiwadi', 'Rajasthan', 'Khairthal-Tijara', 'state', 28.2102, 76.8606],
  ['Chittorgarh', 'Rajasthan', 'Chittorgarh', 'state', 24.8887, 74.6269],
  ['Barmer', 'Rajasthan', 'Barmer', 'state', 25.7521, 71.3967],
  ['Jaisalmer', 'Rajasthan', 'Jaisalmer', 'state', 26.9157, 70.9083],
  ['Nagaur', 'Rajasthan', 'Nagaur', 'state', 27.202, 73.7336],
  ['Tonk', 'Rajasthan', 'Tonk', 'state', 26.1664, 75.7885],
  ['Beawar', 'Rajasthan', 'Beawar', 'state', 26.1011, 74.319],
  ['Kishangarh', 'Rajasthan', 'Ajmer', 'state', 26.5746, 74.8669],
  ['Churu', 'Rajasthan', 'Churu', 'state', 28.2925, 74.9672],
  ['Dausa', 'Rajasthan', 'Dausa', 'state', 26.8932, 76.3375],
  ['Sawai Madhopur', 'Rajasthan', 'Sawai Madhopur', 'state', 26.0173, 76.3426],
  ['Bundi', 'Rajasthan', 'Bundi', 'state', 25.4305, 75.6499],
  ['Baran', 'Rajasthan', 'Baran', 'state', 25.1011, 76.5132],
  ['Jhalawar', 'Rajasthan', 'Jhalawar', 'state', 24.5965, 76.165],
  ['Banswara', 'Rajasthan', 'Banswara', 'state', 23.5461, 74.435],
  ['Dungarpur', 'Rajasthan', 'Dungarpur', 'state', 23.8417, 73.7147],
  ['Mount Abu', 'Rajasthan', 'Sirohi', 'state', 24.5926, 72.7156],
  ['Neemrana', 'Rajasthan', 'Kotputli-Behror', 'state', 27.9889, 76.3834],

  // Sikkim
  ['Gangtok', 'Sikkim', 'Gangtok', 'state', 27.3314, 88.6138],
  ['Namchi', 'Sikkim', 'Namchi', 'state', 27.167, 88.3652],
  ['Gyalshing', 'Sikkim', 'Gyalshing', 'state', 27.2896, 88.2528],
  ['Mangan', 'Sikkim', 'Mangan', 'state', 27.5096, 88.5222],
  ['Rangpo', 'Sikkim', 'Pakyong', 'state', 27.1772, 88.5335],
  ['Jorethang', 'Sikkim', 'Namchi', 'state', 27.1369, 88.273],

  // Tamil Nadu
  ['Chennai', 'Tamil Nadu', 'Chennai', 'state', 13.0827, 80.2707],
  ['Coimbatore', 'Tamil Nadu', 'Coimbatore', 'state', 11.0168, 76.9558],
  ['Madurai', 'Tamil Nadu', 'Madurai', 'state', 9.9252, 78.1198],
  ['Tiruchirappalli', 'Tamil Nadu', 'Tiruchirappalli', 'state', 10.7905, 78.7047],
  ['Salem', 'Tamil Nadu', 'Salem', 'state', 11.6643, 78.146],
  ['Tirunelveli', 'Tamil Nadu', 'Tirunelveli', 'state', 8.7139, 77.7567],
  ['Tiruppur', 'Tamil Nadu', 'Tiruppur', 'state', 11.1085, 77.3411],
  ['Erode', 'Tamil Nadu', 'Erode', 'state', 11.341, 77.7172],
  ['Vellore', 'Tamil Nadu', 'Vellore', 'state', 12.9165, 79.1325],
  ['Thoothukudi', 'Tamil Nadu', 'Thoothukudi', 'state', 8.7642, 78.1348],
  ['Thanjavur', 'Tamil Nadu', 'Thanjavur', 'state', 10.787, 79.1378],
  ['Dindigul', 'Tamil Nadu', 'Dindigul', 'state', 10.3624, 77.9695],
  ['Nagercoil', 'Tamil Nadu', 'Kanniyakumari', 'state', 8.1833, 77.4119],
  ['Hosur', 'Tamil Nadu', 'Krishnagiri', 'state', 12.7409, 77.8253],
  ['Kanchipuram', 'Tamil Nadu', 'Kanchipuram', 'state', 12.8342, 79.7036],
  ['Cuddalore', 'Tamil Nadu', 'Cuddalore', 'state', 11.748, 79.7714],
  ['Karur', 'Tamil Nadu', 'Karur', 'state', 10.9601, 78.0766],
  ['Kumbakonam', 'Tamil Nadu', 'Thanjavur', 'state', 10.9617, 79.3881],
  ['Sivakasi', 'Tamil Nadu', 'Virudhunagar', 'state', 9.4533, 77.8024],
  ['Namakkal', 'Tamil Nadu', 'Namakkal', 'state', 11.2189, 78.1674],
  ['Karaikudi', 'Tamil Nadu', 'Sivaganga', 'state', 10.0735, 78.7732],
  ['Ooty (Udhagamandalam)', 'Tamil Nadu', 'Nilgiris', 'state', 11.4102, 76.695],
  ['Chengalpattu', 'Tamil Nadu', 'Chengalpattu', 'state', 12.6921, 79.976],
  ['Tambaram', 'Tamil Nadu', 'Chengalpattu', 'state', 12.9249, 80.1],
  ['Tiruvannamalai', 'Tamil Nadu', 'Tiruvannamalai', 'state', 12.2253, 79.0747],
  ['Krishnagiri', 'Tamil Nadu', 'Krishnagiri', 'state', 12.5186, 78.2137],
  ['Dharmapuri', 'Tamil Nadu', 'Dharmapuri', 'state', 12.1211, 78.1582],
  ['Villupuram', 'Tamil Nadu', 'Villupuram', 'state', 11.9401, 79.4861],
  ['Nagapattinam', 'Tamil Nadu', 'Nagapattinam', 'state', 10.7672, 79.8449],
  ['Pudukkottai', 'Tamil Nadu', 'Pudukkottai', 'state', 10.3833, 78.8001],
  ['Ramanathapuram', 'Tamil Nadu', 'Ramanathapuram', 'state', 9.3639, 78.8395],
  ['Theni', 'Tamil Nadu', 'Theni', 'state', 10.0104, 77.4768],
  ['Pollachi', 'Tamil Nadu', 'Coimbatore', 'state', 10.6609, 77.0048],
  ['Avadi', 'Tamil Nadu', 'Tiruvallur', 'state', 13.1067, 80.097],
  ['Kattankulathur', 'Tamil Nadu', 'Chengalpattu', 'state', 12.823, 80.0444],

  // Telangana
  ['Hyderabad', 'Telangana', 'Hyderabad', 'state', 17.385, 78.4867],
  ['Warangal', 'Telangana', 'Warangal', 'state', 17.9689, 79.5941],
  ['Nizamabad', 'Telangana', 'Nizamabad', 'state', 18.6725, 78.0941],
  ['Karimnagar', 'Telangana', 'Karimnagar', 'state', 18.4386, 79.1288],
  ['Khammam', 'Telangana', 'Khammam', 'state', 17.2473, 80.1514],
  ['Ramagundam', 'Telangana', 'Peddapalli', 'state', 18.755, 79.474],
  ['Mahbubnagar', 'Telangana', 'Mahbubnagar', 'state', 16.7488, 78.0035],
  ['Nalgonda', 'Telangana', 'Nalgonda', 'state', 17.0575, 79.2684],
  ['Adilabad', 'Telangana', 'Adilabad', 'state', 19.6641, 78.532],
  ['Suryapet', 'Telangana', 'Suryapet', 'state', 17.1314, 79.6336],
  ['Miryalaguda', 'Telangana', 'Nalgonda', 'state', 16.8738, 79.566],
  ['Siddipet', 'Telangana', 'Siddipet', 'state', 18.1019, 78.852],
  ['Secunderabad', 'Telangana', 'Hyderabad', 'state', 17.4399, 78.4983],
  ['Sangareddy', 'Telangana', 'Sangareddy', 'state', 17.614, 78.0817],
  ['Mancherial', 'Telangana', 'Mancherial', 'state', 18.8756, 79.4591],
  ['Kothagudem', 'Telangana', 'Bhadradri Kothagudem', 'state', 17.5544, 80.6197],
  ['Jagitial', 'Telangana', 'Jagitial', 'state', 18.7895, 78.912],
  ['Medak', 'Telangana', 'Medak', 'state', 18.0462, 78.2608],
  ['Kamareddy', 'Telangana', 'Kamareddy', 'state', 18.3204, 78.342],
  ['Vikarabad', 'Telangana', 'Vikarabad', 'state', 17.3364, 77.9048],

  // Tripura
  ['Agartala', 'Tripura', 'West Tripura', 'state', 23.8315, 91.2868],
  ['Udaipur (Tripura)', 'Tripura', 'Gomati', 'state', 23.5333, 91.4833],
  ['Dharmanagar', 'Tripura', 'North Tripura', 'state', 24.3746, 92.167],
  ['Kailashahar', 'Tripura', 'Unakoti', 'state', 24.3316, 92.0033],
  ['Belonia', 'Tripura', 'South Tripura', 'state', 23.2518, 91.4541],
  ['Ambassa', 'Tripura', 'Dhalai', 'state', 23.928, 91.855],
  ['Khowai', 'Tripura', 'Khowai', 'state', 24.0667, 91.6],

  // Uttar Pradesh
  ['Lucknow', 'Uttar Pradesh', 'Lucknow', 'state', 26.8467, 80.9462],
  ['Kanpur', 'Uttar Pradesh', 'Kanpur Nagar', 'state', 26.4499, 80.3319],
  ['Ghaziabad', 'Uttar Pradesh', 'Ghaziabad', 'state', 28.6692, 77.4538],
  ['Noida', 'Uttar Pradesh', 'Gautam Buddha Nagar', 'state', 28.5355, 77.391],
  ['Greater Noida', 'Uttar Pradesh', 'Gautam Buddha Nagar', 'state', 28.4744, 77.504],
  ['Agra', 'Uttar Pradesh', 'Agra', 'state', 27.1767, 78.0081],
  ['Varanasi', 'Uttar Pradesh', 'Varanasi', 'state', 25.3176, 82.9739],
  ['Meerut', 'Uttar Pradesh', 'Meerut', 'state', 28.9845, 77.7064],
  ['Prayagraj', 'Uttar Pradesh', 'Prayagraj', 'state', 25.4358, 81.8463],
  ['Bareilly', 'Uttar Pradesh', 'Bareilly', 'state', 28.367, 79.4304],
  ['Aligarh', 'Uttar Pradesh', 'Aligarh', 'state', 27.8974, 78.088],
  ['Moradabad', 'Uttar Pradesh', 'Moradabad', 'state', 28.8386, 78.7733],
  ['Saharanpur', 'Uttar Pradesh', 'Saharanpur', 'state', 29.968, 77.5552],
  ['Gorakhpur', 'Uttar Pradesh', 'Gorakhpur', 'state', 26.7606, 83.3732],
  ['Jhansi', 'Uttar Pradesh', 'Jhansi', 'state', 25.4484, 78.5685],
  ['Firozabad', 'Uttar Pradesh', 'Firozabad', 'state', 27.1591, 78.3957],
  ['Muzaffarnagar', 'Uttar Pradesh', 'Muzaffarnagar', 'state', 29.4727, 77.7085],
  ['Mathura', 'Uttar Pradesh', 'Mathura', 'state', 27.4924, 77.6737],
  ['Ayodhya', 'Uttar Pradesh', 'Ayodhya', 'state', 26.7922, 82.1998],
  ['Rampur', 'Uttar Pradesh', 'Rampur', 'state', 28.7983, 79.022],
  ['Shahjahanpur', 'Uttar Pradesh', 'Shahjahanpur', 'state', 27.8815, 79.912],
  ['Farrukhabad', 'Uttar Pradesh', 'Farrukhabad', 'state', 27.392, 79.58],
  ['Maunath Bhanjan (Mau)', 'Uttar Pradesh', 'Mau', 'state', 25.9417, 83.5611],
  ['Hapur', 'Uttar Pradesh', 'Hapur', 'state', 28.7306, 77.7759],
  ['Etawah', 'Uttar Pradesh', 'Etawah', 'state', 26.7855, 79.021],
  ['Mirzapur', 'Uttar Pradesh', 'Mirzapur', 'state', 25.1337, 82.5644],
  ['Bulandshahr', 'Uttar Pradesh', 'Bulandshahr', 'state', 28.407, 77.8498],
  ['Sambhal', 'Uttar Pradesh', 'Sambhal', 'state', 28.5844, 78.5718],
  ['Amroha', 'Uttar Pradesh', 'Amroha', 'state', 28.9034, 78.4673],
  ['Hardoi', 'Uttar Pradesh', 'Hardoi', 'state', 27.3944, 80.1311],
  ['Fatehpur (UP)', 'Uttar Pradesh', 'Fatehpur', 'state', 25.921, 80.8139],
  ['Raebareli', 'Uttar Pradesh', 'Raebareli', 'state', 26.2345, 81.2409],
  ['Orai', 'Uttar Pradesh', 'Jalaun', 'state', 25.9898, 79.45],
  ['Bahraich', 'Uttar Pradesh', 'Bahraich', 'state', 27.5706, 81.5977],
  ['Jaunpur', 'Uttar Pradesh', 'Jaunpur', 'state', 25.7464, 82.6837],
  ['Unnao', 'Uttar Pradesh', 'Unnao', 'state', 26.5393, 80.4878],
  ['Sitapur', 'Uttar Pradesh', 'Sitapur', 'state', 27.568, 80.679],
  ['Lakhimpur Kheri', 'Uttar Pradesh', 'Lakhimpur Kheri', 'state', 27.9462, 80.7787],
  ['Banda', 'Uttar Pradesh', 'Banda', 'state', 25.4776, 80.3355],
  ['Pilibhit', 'Uttar Pradesh', 'Pilibhit', 'state', 28.6312, 79.8044],
  ['Barabanki', 'Uttar Pradesh', 'Barabanki', 'state', 26.9235, 81.1835],
  ['Sultanpur', 'Uttar Pradesh', 'Sultanpur', 'state', 26.2648, 82.0727],
  ['Azamgarh', 'Uttar Pradesh', 'Azamgarh', 'state', 26.0739, 83.1859],
  ['Bijnor', 'Uttar Pradesh', 'Bijnor', 'state', 29.3724, 78.1358],
  ['Basti', 'Uttar Pradesh', 'Basti', 'state', 26.814, 82.763],
  ['Ballia', 'Uttar Pradesh', 'Ballia', 'state', 25.758, 84.1487],
  ['Deoria', 'Uttar Pradesh', 'Deoria', 'state', 26.5024, 83.7791],
  ['Gonda', 'Uttar Pradesh', 'Gonda', 'state', 27.134, 81.9619],
  ['Mainpuri', 'Uttar Pradesh', 'Mainpuri', 'state', 27.2286, 79.0252],
  ['Modinagar', 'Uttar Pradesh', 'Ghaziabad', 'state', 28.8318, 77.5812],

  // Uttarakhand
  ['Dehradun', 'Uttarakhand', 'Dehradun', 'state', 30.3165, 78.0322],
  ['Haridwar', 'Uttarakhand', 'Haridwar', 'state', 29.9457, 78.1642],
  ['Roorkee', 'Uttarakhand', 'Haridwar', 'state', 29.8543, 77.888],
  ['Haldwani', 'Uttarakhand', 'Nainital', 'state', 29.2183, 79.513],
  ['Rudrapur', 'Uttarakhand', 'Udham Singh Nagar', 'state', 28.9875, 79.4141],
  ['Kashipur', 'Uttarakhand', 'Udham Singh Nagar', 'state', 29.2104, 78.9619],
  ['Rishikesh', 'Uttarakhand', 'Dehradun', 'state', 30.0869, 78.2676],
  ['Nainital', 'Uttarakhand', 'Nainital', 'state', 29.3919, 79.4542],
  ['Pithoragarh', 'Uttarakhand', 'Pithoragarh', 'state', 29.5829, 80.2182],
  ['Almora', 'Uttarakhand', 'Almora', 'state', 29.5892, 79.6467],
  ['Srinagar (UK)', 'Uttarakhand', 'Pauri Garhwal', 'state', 30.2245, 78.7986],
  ['Kotdwar', 'Uttarakhand', 'Pauri Garhwal', 'state', 29.7464, 78.5228],
  ['Tehri', 'Uttarakhand', 'Tehri Garhwal', 'state', 30.3753, 78.435],
  ['Mussoorie', 'Uttarakhand', 'Dehradun', 'state', 30.4598, 78.0644],
  ['Pantnagar', 'Uttarakhand', 'Udham Singh Nagar', 'state', 29.0211, 79.4897],

  // West Bengal
  ['Kolkata', 'West Bengal', 'Kolkata', 'state', 22.5726, 88.3639],
  ['Howrah', 'West Bengal', 'Howrah', 'state', 22.5958, 88.2636],
  ['Durgapur', 'West Bengal', 'Paschim Bardhaman', 'state', 23.5204, 87.3119],
  ['Asansol', 'West Bengal', 'Paschim Bardhaman', 'state', 23.6739, 86.9524],
  ['Siliguri', 'West Bengal', 'Darjeeling', 'state', 26.7271, 88.3953],
  ['Kharagpur', 'West Bengal', 'Paschim Medinipur', 'state', 22.346, 87.232],
  ['Bardhaman', 'West Bengal', 'Purba Bardhaman', 'state', 23.2324, 87.8615],
  ['Malda', 'West Bengal', 'Malda', 'state', 25.0108, 88.1411],
  ['Baharampur', 'West Bengal', 'Murshidabad', 'state', 24.1047, 88.2512],
  ['Haldia', 'West Bengal', 'Purba Medinipur', 'state', 22.0667, 88.0698],
  ['Kalyani', 'West Bengal', 'Nadia', 'state', 22.9751, 88.4345],
  ['Krishnanagar', 'West Bengal', 'Nadia', 'state', 23.4013, 88.5016],
  ['Jalpaiguri', 'West Bengal', 'Jalpaiguri', 'state', 26.5435, 88.7196],
  ['Raiganj', 'West Bengal', 'Uttar Dinajpur', 'state', 25.6197, 88.1256],
  ['Balurghat', 'West Bengal', 'Dakshin Dinajpur', 'state', 25.2285, 88.7773],
  ['Bankura', 'West Bengal', 'Bankura', 'state', 23.2313, 87.0784],
  ['Purulia', 'West Bengal', 'Purulia', 'state', 23.3322, 86.3616],
  ['Midnapore', 'West Bengal', 'Paschim Medinipur', 'state', 22.4257, 87.3199],
  ['Darjeeling', 'West Bengal', 'Darjeeling', 'state', 27.041, 88.2663],
  ['Cooch Behar', 'West Bengal', 'Cooch Behar', 'state', 26.3452, 89.4482],
  ['Alipurduar', 'West Bengal', 'Alipurduar', 'state', 26.4918, 89.5271],
  ['Kalimpong', 'West Bengal', 'Kalimpong', 'state', 27.0594, 88.4695],
  ['Bolpur (Santiniketan)', 'West Bengal', 'Birbhum', 'state', 23.6687, 87.6828],
  ['Suri', 'West Bengal', 'Birbhum', 'state', 23.9056, 87.5269],
  ['Salt Lake (Bidhannagar)', 'West Bengal', 'North 24 Parganas', 'state', 22.5867, 88.417],
  ['Barasat', 'West Bengal', 'North 24 Parganas', 'state', 22.7228, 88.4806],
  ['Serampore', 'West Bengal', 'Hooghly', 'state', 22.7524, 88.3408],
  ['Chinsurah', 'West Bengal', 'Hooghly', 'state', 22.8935, 88.3976],

  // 8 Union Territories
  // 1. Andaman and Nicobar Islands
  ['Sri Vijaya Puram (Port Blair)', 'Andaman and Nicobar Islands', 'South Andaman', 'ut', 11.6234, 92.7265],
  ['Diglipur', 'Andaman and Nicobar Islands', 'North and Middle Andaman', 'ut', 13.2496, 92.9762],
  ['Mayabunder', 'Andaman and Nicobar Islands', 'North and Middle Andaman', 'ut', 12.9234, 92.9016],
  ['Car Nicobar', 'Andaman and Nicobar Islands', 'Nicobar', 'ut', 9.1538, 92.7752],

  // 2. Chandigarh
  ['Chandigarh', 'Chandigarh', 'Chandigarh', 'ut', 30.7333, 76.7794],

  // 3. Dadra and Nagar Haveli and Daman and Diu
  ['Daman', 'Dadra and Nagar Haveli and Daman and Diu', 'Daman', 'ut', 20.3974, 72.8328],
  ['Diu', 'Dadra and Nagar Haveli and Daman and Diu', 'Diu', 'ut', 20.7144, 70.9874],
  ['Silvassa', 'Dadra and Nagar Haveli and Daman and Diu', 'Dadra and Nagar Haveli', 'ut', 20.2763, 73.0083],

  // 4. Delhi (NCT)
  ['New Delhi', 'Delhi', 'New Delhi', 'ut', 28.6139, 77.209],
  ['Delhi', 'Delhi', 'Central Delhi', 'ut', 28.7041, 77.1025],
  ['Dwarka', 'Delhi', 'South West Delhi', 'ut', 28.5921, 77.046],
  ['Rohini', 'Delhi', 'North West Delhi', 'ut', 28.7495, 77.0565],
  ['Saket', 'Delhi', 'South Delhi', 'ut', 28.5245, 77.2066],
  ['Shahdara', 'Delhi', 'Shahdara', 'ut', 28.6731, 77.289],
  ['Hauz Khas', 'Delhi', 'South Delhi', 'ut', 28.5494, 77.2001],
  ['Okhla', 'Delhi', 'South East Delhi', 'ut', 28.5355, 77.2732],

  // 5. Jammu and Kashmir
  ['Srinagar', 'Jammu and Kashmir', 'Srinagar', 'ut', 34.0837, 74.7973],
  ['Jammu', 'Jammu and Kashmir', 'Jammu', 'ut', 32.7266, 74.857],
  ['Anantnag', 'Jammu and Kashmir', 'Anantnag', 'ut', 33.7311, 75.1487],
  ['Baramulla', 'Jammu and Kashmir', 'Baramulla', 'ut', 34.209, 74.3428],
  ['Udhampur', 'Jammu and Kashmir', 'Udhampur', 'ut', 32.916, 75.1416],
  ['Kathua', 'Jammu and Kashmir', 'Kathua', 'ut', 32.3865, 75.5186],
  ['Sopore', 'Jammu and Kashmir', 'Baramulla', 'ut', 34.2987, 74.4701],
  ['Pulwama', 'Jammu and Kashmir', 'Pulwama', 'ut', 33.8716, 74.8946],
  ['Kupwara', 'Jammu and Kashmir', 'Kupwara', 'ut', 34.5262, 74.2546],
  ['Rajouri', 'Jammu and Kashmir', 'Rajouri', 'ut', 33.3792, 74.3095],
  ['Poonch', 'Jammu and Kashmir', 'Poonch', 'ut', 33.7703, 74.0924],
  ['Katra', 'Jammu and Kashmir', 'Reasi', 'ut', 32.9916, 74.9319],

  // 6. Ladakh
  ['Leh', 'Ladakh', 'Leh', 'ut', 34.1526, 77.5771],
  ['Kargil', 'Ladakh', 'Kargil', 'ut', 34.5539, 76.1349],

  // 7. Lakshadweep
  ['Kavaratti', 'Lakshadweep', 'Lakshadweep', 'ut', 10.5667, 72.6417],
  ['Agatti', 'Lakshadweep', 'Lakshadweep', 'ut', 10.8569, 72.1942],
  ['Minicoy', 'Lakshadweep', 'Lakshadweep', 'ut', 8.2827, 73.0504],

  // 8. Puducherry
  ['Puducherry', 'Puducherry', 'Puducherry', 'ut', 11.9416, 79.8083],
  ['Karaikal', 'Puducherry', 'Karaikal', 'ut', 10.9254, 79.838],
  ['Mahe', 'Puducherry', 'Mahe', 'ut', 11.7016, 75.5364],
  ['Yanam', 'Puducherry', 'Yanam', 'ut', 16.7333, 82.2167],
];

export function makeCitySlug(name: string, state: string): string {
  const slug = `${name}-${state}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return slug || 'india-city';
}

export const INDIA_CITIES: IndiaCity[] = RAW_INDIA_CITIES.map(([name, state, district, stateType, lat, lng]) => {
  const slug = makeCitySlug(name, state);
  return {
    id: slug,
    name,
    state,
    district,
    stateType,
    lat,
    lng,
    slug,
    source: 'Census of India & OpenStreetMap',
  };
});

export function mergeIndiaCities(customCities: IndiaCity[] = []): IndiaCity[] {
  if (!customCities || customCities.length === 0) return INDIA_CITIES;
  const byId = new Map<string, IndiaCity>();
  for (const city of INDIA_CITIES) {
    byId.set(city.id, city);
  }
  for (const city of customCities) {
    const key = city.id || makeCitySlug(city.name, city.state);
    byId.set(key, {
      ...city,
      id: key,
      slug: city.slug || key,
    });
  }
  return Array.from(byId.values());
}

export function searchIndiaCities(
  query: string,
  customCities: IndiaCity[] = [],
  maxResults = 40
): IndiaCity[] {
  const trimmed = query.trim().toLowerCase();
  if (trimmed.length < 2) return [];
  const pool = mergeIndiaCities(customCities);
  const scored: { city: IndiaCity; rank: number }[] = [];

  for (const city of pool) {
    const nameL = city.name.toLowerCase();
    const distL = city.district.toLowerCase();
    const stateL = city.state.toLowerCase();
    let rank = 99;
    if (nameL.startsWith(trimmed)) rank = 0;
    else if (nameL.includes(trimmed)) rank = 1;
    else if (distL.startsWith(trimmed)) rank = 2;
    else if (stateL.startsWith(trimmed)) rank = 3;
    else if (distL.includes(trimmed) || stateL.includes(trimmed)) rank = 4;

    if (rank < 99) {
      scored.push({ city, rank });
    }
  }

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return a.city.name.localeCompare(b.city.name);
  });

  return scored.slice(0, maxResults).map((entry) => entry.city);
}

export function groupCitiesByState(cities: IndiaCity[]): { state: string; stateType: 'state' | 'ut'; cities: IndiaCity[] }[] {
  const grouped = new Map<string, { state: string; stateType: 'state' | 'ut'; cities: IndiaCity[] }>();
  for (const city of cities) {
    const existing = grouped.get(city.state);
    if (existing) {
      existing.cities.push(city);
    } else {
      grouped.set(city.state, {
        state: city.state,
        stateType: city.stateType,
        cities: [city],
      });
    }
  }
  return Array.from(grouped.values()).sort((a, b) => a.state.localeCompare(b.state));
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestIndiaCity(
  lat: number,
  lng: number,
  customCities: IndiaCity[] = []
): { city: IndiaCity; distanceKm: number } {
  const pool = mergeIndiaCities(customCities);
  let bestCity = pool[0];
  let bestDist = Infinity;
  for (const city of pool) {
    const d = haversineDistanceKm(lat, lng, city.lat, city.lng);
    if (d < bestDist) {
      bestDist = d;
      bestCity = city;
    }
  }
  return { city: bestCity, distanceKm: Math.round(bestDist) };
}

export function resolveIndiaCity(name: string, customCities: IndiaCity[] = []): IndiaCity | undefined {
  const trimmed = name.trim().toLowerCase();
  if (!trimmed) return undefined;
  const pool = mergeIndiaCities(customCities);
  return (
    pool.find((c) => c.name.toLowerCase() === trimmed) ||
    pool.find((c) => c.name.toLowerCase().startsWith(trimmed)) ||
    pool.find((c) => c.slug.toLowerCase() === trimmed)
  );
}
