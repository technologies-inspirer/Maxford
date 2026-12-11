// Countries, provinces/regions and their cities for the school form (shared by the browser and the API, which
// checks that the city belongs to the chosen province). Add a country or a city here.
export const LOCATIONS = {
  Pakistan: {
    Punjab: ['Ahmedpur East', 'Attock', 'Bahawalnagar', 'Bahawalpur', 'Bhakkar', 'Burewala', 'Chakwal', 'Chiniot', 'Dera Ghazi Khan', 'Faisalabad', 'Gojra', 'Gujranwala', 'Gujrat', 'Hafizabad', 'Jhang', 'Jhelum', 'Kamoke', 'Kasur', 'Khanewal', 'Khanpur', 'Khushab', 'Lahore', 'Layyah', 'Lodhran', 'Mandi Bahauddin', 'Mianwali', 'Multan', 'Muridke', 'Murree', 'Muzaffargarh', 'Narowal', 'Nankana Sahib', 'Okara', 'Pakpattan', 'Rahim Yar Khan', 'Rajanpur', 'Rawalpindi', 'Sadiqabad', 'Sahiwal', 'Sargodha', 'Sheikhupura', 'Sialkot', 'Toba Tek Singh', 'Vehari', 'Wazirabad'],
    Sindh: ['Badin', 'Dadu', 'Ghotki', 'Hyderabad', 'Jacobabad', 'Jamshoro', 'Karachi', 'Khairpur', 'Larkana', 'Mirpur Khas', 'Nawabshah', 'Sanghar', 'Shikarpur', 'Sukkur', 'Tando Adam', 'Tando Allahyar', 'Thatta', 'Umerkot'],
    'Khyber Pakhtunkhwa': ['Abbottabad', 'Bannu', 'Battagram', 'Charsadda', 'Chitral', 'Dera Ismail Khan', 'Haripur', 'Karak', 'Kohat', 'Lakki Marwat', 'Mansehra', 'Mardan', 'Mingora', 'Nowshera', 'Peshawar', 'Swabi', 'Swat', 'Timergara'],
    Balochistan: ['Chaman', 'Gwadar', 'Hub', 'Khuzdar', 'Loralai', 'Quetta', 'Sibi', 'Turbat', 'Zhob'],
    'Islamabad Capital Territory': ['Islamabad'],
    'Gilgit-Baltistan': ['Chilas', 'Gilgit', 'Hunza', 'Skardu'],
    'Azad Jammu and Kashmir': ['Bagh', 'Bhimber', 'Kotli', 'Mirpur', 'Muzaffarabad', 'Rawalakot']
  }
};
export const COUNTRIES = Object.keys(LOCATIONS);
export const DEFAULT_COUNTRY = 'Pakistan';
export const provincesOf = country => Object.keys(LOCATIONS[country] || {});
export const citiesOf = (country, province) => LOCATIONS[country]?.[province] || [];
