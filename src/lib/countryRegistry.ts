// Complete Country Registry
// Maps UN numeric codes (from react-simple-maps topojson) → ISO3 → display info
// This is the single source of truth for all geography resolution in the simulator.

export type MacroRegion =
    | 'North America'
    | 'Latin America'
    | 'Europe'
    | 'Africa'
    | 'Middle East'
    | 'Asia'
    | 'Oceania'
    | 'Central Asia'
    | 'Caribbean';

export interface CountryEntry {
    iso3: string;
    iso2: string;
    name: string;       // Official display name
    macro_region: MacroRegion;
    sub_region?: string;
}

// Full mapping of UN numeric → country info
// Source: UN Statistics Division M49 Standard + ISO 3166
const registry: Record<string, CountryEntry> = {
    "004": { iso3: "AFG", iso2: "AF", name: "Afghanistan", macro_region: "Asia", sub_region: "Southern Asia" },
    "008": { iso3: "ALB", iso2: "AL", name: "Albania", macro_region: "Europe", sub_region: "Southern Europe" },
    "012": { iso3: "DZA", iso2: "DZ", name: "Algeria", macro_region: "Africa", sub_region: "Northern Africa" },
    "016": { iso3: "ASM", iso2: "AS", name: "American Samoa", macro_region: "Oceania", sub_region: "Polynesia" },
    "020": { iso3: "AND", iso2: "AD", name: "Andorra", macro_region: "Europe", sub_region: "Southern Europe" },
    "024": { iso3: "AGO", iso2: "AO", name: "Angola", macro_region: "Africa", sub_region: "Middle Africa" },
    "028": { iso3: "ATG", iso2: "AG", name: "Antigua and Barbuda", macro_region: "Caribbean", sub_region: "Caribbean" },
    "032": { iso3: "ARG", iso2: "AR", name: "Argentina", macro_region: "Latin America", sub_region: "South America" },
    "036": { iso3: "AUS", iso2: "AU", name: "Australia", macro_region: "Oceania", sub_region: "Australia and New Zealand" },
    "040": { iso3: "AUT", iso2: "AT", name: "Austria", macro_region: "Europe", sub_region: "Western Europe" },
    "031": { iso3: "AZE", iso2: "AZ", name: "Azerbaijan", macro_region: "Central Asia", sub_region: "Western Asia" },
    "044": { iso3: "BHS", iso2: "BS", name: "Bahamas", macro_region: "Caribbean", sub_region: "Caribbean" },
    "048": { iso3: "BHR", iso2: "BH", name: "Bahrain", macro_region: "Middle East", sub_region: "Western Asia" },
    "050": { iso3: "BGD", iso2: "BD", name: "Bangladesh", macro_region: "Asia", sub_region: "Southern Asia" },
    "051": { iso3: "ARM", iso2: "AM", name: "Armenia", macro_region: "Central Asia", sub_region: "Western Asia" },
    "052": { iso3: "BRB", iso2: "BB", name: "Barbados", macro_region: "Caribbean", sub_region: "Caribbean" },
    "056": { iso3: "BEL", iso2: "BE", name: "Belgium", macro_region: "Europe", sub_region: "Western Europe" },
    "060": { iso3: "BMU", iso2: "BM", name: "Bermuda", macro_region: "North America", sub_region: "Northern America" },
    "064": { iso3: "BTN", iso2: "BT", name: "Bhutan", macro_region: "Asia", sub_region: "Southern Asia" },
    "068": { iso3: "BOL", iso2: "BO", name: "Bolivia", macro_region: "Latin America", sub_region: "South America" },
    "070": { iso3: "BIH", iso2: "BA", name: "Bosnia and Herzegovina", macro_region: "Europe", sub_region: "Southern Europe" },
    "072": { iso3: "BWA", iso2: "BW", name: "Botswana", macro_region: "Africa", sub_region: "Southern Africa" },
    "076": { iso3: "BRA", iso2: "BR", name: "Brazil", macro_region: "Latin America", sub_region: "South America" },
    "112": { iso3: "BLR", iso2: "BY", name: "Belarus", macro_region: "Europe", sub_region: "Eastern Europe" },
    "084": { iso3: "BLZ", iso2: "BZ", name: "Belize", macro_region: "Latin America", sub_region: "Central America" },
    "086": { iso3: "IOT", iso2: "IO", name: "British Indian Ocean Territory", macro_region: "Asia", sub_region: "Southern Asia" },
    "096": { iso3: "BRN", iso2: "BN", name: "Brunei Darussalam", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "100": { iso3: "BGR", iso2: "BG", name: "Bulgaria", macro_region: "Europe", sub_region: "Eastern Europe" },
    "104": { iso3: "MMR", iso2: "MM", name: "Myanmar", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "108": { iso3: "BDI", iso2: "BI", name: "Burundi", macro_region: "Africa", sub_region: "Eastern Africa" },
    "116": { iso3: "KHM", iso2: "KH", name: "Cambodia", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "120": { iso3: "CMR", iso2: "CM", name: "Cameroon", macro_region: "Africa", sub_region: "Middle Africa" },
    "124": { iso3: "CAN", iso2: "CA", name: "Canada", macro_region: "North America", sub_region: "Northern America" },
    "132": { iso3: "CPV", iso2: "CV", name: "Cabo Verde", macro_region: "Africa", sub_region: "Western Africa" },
    "140": { iso3: "CAF", iso2: "CF", name: "Central African Republic", macro_region: "Africa", sub_region: "Middle Africa" },
    "144": { iso3: "LKA", iso2: "LK", name: "Sri Lanka", macro_region: "Asia", sub_region: "Southern Asia" },
    "148": { iso3: "TCD", iso2: "TD", name: "Chad", macro_region: "Africa", sub_region: "Middle Africa" },
    "152": { iso3: "CHL", iso2: "CL", name: "Chile", macro_region: "Latin America", sub_region: "South America" },
    "156": { iso3: "CHN", iso2: "CN", name: "China", macro_region: "Asia", sub_region: "Eastern Asia" },
    "170": { iso3: "COL", iso2: "CO", name: "Colombia", macro_region: "Latin America", sub_region: "South America" },
    "174": { iso3: "COM", iso2: "KM", name: "Comoros", macro_region: "Africa", sub_region: "Eastern Africa" },
    "175": { iso3: "MYT", iso2: "YT", name: "Mayotte", macro_region: "Africa", sub_region: "Eastern Africa" },
    "178": { iso3: "COG", iso2: "CG", name: "Congo", macro_region: "Africa", sub_region: "Middle Africa" },
    "180": { iso3: "COD", iso2: "CD", name: "DR Congo", macro_region: "Africa", sub_region: "Middle Africa" },
    "188": { iso3: "CRI", iso2: "CR", name: "Costa Rica", macro_region: "Latin America", sub_region: "Central America" },
    "191": { iso3: "HRV", iso2: "HR", name: "Croatia", macro_region: "Europe", sub_region: "Southern Europe" },
    "192": { iso3: "CUB", iso2: "CU", name: "Cuba", macro_region: "Caribbean", sub_region: "Caribbean" },
    "196": { iso3: "CYP", iso2: "CY", name: "Cyprus", macro_region: "Middle East", sub_region: "Western Asia" },
    "203": { iso3: "CZE", iso2: "CZ", name: "Czechia", macro_region: "Europe", sub_region: "Eastern Europe" },
    "204": { iso3: "BEN", iso2: "BJ", name: "Benin", macro_region: "Africa", sub_region: "Western Africa" },
    "208": { iso3: "DNK", iso2: "DK", name: "Denmark", macro_region: "Europe", sub_region: "Northern Europe" },
    "214": { iso3: "DOM", iso2: "DO", name: "Dominican Republic", macro_region: "Caribbean", sub_region: "Caribbean" },
    "218": { iso3: "ECU", iso2: "EC", name: "Ecuador", macro_region: "Latin America", sub_region: "South America" },
    "222": { iso3: "SLV", iso2: "SV", name: "El Salvador", macro_region: "Latin America", sub_region: "Central America" },
    "226": { iso3: "GNQ", iso2: "GQ", name: "Equatorial Guinea", macro_region: "Africa", sub_region: "Middle Africa" },
    "231": { iso3: "ETH", iso2: "ET", name: "Ethiopia", macro_region: "Africa", sub_region: "Eastern Africa" },
    "232": { iso3: "ERI", iso2: "ER", name: "Eritrea", macro_region: "Africa", sub_region: "Eastern Africa" },
    "233": { iso3: "EST", iso2: "EE", name: "Estonia", macro_region: "Europe", sub_region: "Northern Europe" },
    "238": { iso3: "FLK", iso2: "FK", name: "Falkland Islands", macro_region: "Latin America", sub_region: "South America" },
    "242": { iso3: "FJI", iso2: "FJ", name: "Fiji", macro_region: "Oceania", sub_region: "Melanesia" },
    "246": { iso3: "FIN", iso2: "FI", name: "Finland", macro_region: "Europe", sub_region: "Northern Europe" },
    "250": { iso3: "FRA", iso2: "FR", name: "France", macro_region: "Europe", sub_region: "Western Europe" },
    "258": { iso3: "PYF", iso2: "PF", name: "French Polynesia", macro_region: "Oceania", sub_region: "Polynesia" },
    "260": { iso3: "ATF", iso2: "TF", name: "French Southern Territories", macro_region: "Africa", sub_region: "Sub-Saharan Africa" },
    "266": { iso3: "GAB", iso2: "GA", name: "Gabon", macro_region: "Africa", sub_region: "Middle Africa" },
    "268": { iso3: "GEO", iso2: "GE", name: "Georgia", macro_region: "Central Asia", sub_region: "Western Asia" },
    "270": { iso3: "GMB", iso2: "GM", name: "Gambia", macro_region: "Africa", sub_region: "Western Africa" },
    "275": { iso3: "PSE", iso2: "PS", name: "Palestine", macro_region: "Middle East", sub_region: "Western Asia" },
    "276": { iso3: "DEU", iso2: "DE", name: "Germany", macro_region: "Europe", sub_region: "Western Europe" },
    "288": { iso3: "GHA", iso2: "GH", name: "Ghana", macro_region: "Africa", sub_region: "Western Africa" },
    "292": { iso3: "GIB", iso2: "GI", name: "Gibraltar", macro_region: "Europe", sub_region: "Southern Europe" },
    "300": { iso3: "GRC", iso2: "GR", name: "Greece", macro_region: "Europe", sub_region: "Southern Europe" },
    "308": { iso3: "GRD", iso2: "GD", name: "Grenada", macro_region: "Caribbean", sub_region: "Caribbean" },
    "320": { iso3: "GTM", iso2: "GT", name: "Guatemala", macro_region: "Latin America", sub_region: "Central America" },
    "324": { iso3: "GIN", iso2: "GN", name: "Guinea", macro_region: "Africa", sub_region: "Western Africa" },
    "328": { iso3: "GUY", iso2: "GY", name: "Guyana", macro_region: "Latin America", sub_region: "South America" },
    "332": { iso3: "HTI", iso2: "HT", name: "Haiti", macro_region: "Caribbean", sub_region: "Caribbean" },
    "336": { iso3: "VAT", iso2: "VA", name: "Holy See", macro_region: "Europe", sub_region: "Southern Europe" },
    "340": { iso3: "HND", iso2: "HN", name: "Honduras", macro_region: "Latin America", sub_region: "Central America" },
    "344": { iso3: "HKG", iso2: "HK", name: "Hong Kong", macro_region: "Asia", sub_region: "Eastern Asia" },
    "348": { iso3: "HUN", iso2: "HU", name: "Hungary", macro_region: "Europe", sub_region: "Eastern Europe" },
    "352": { iso3: "ISL", iso2: "IS", name: "Iceland", macro_region: "Europe", sub_region: "Northern Europe" },
    "356": { iso3: "IND", iso2: "IN", name: "India", macro_region: "Asia", sub_region: "Southern Asia" },
    "360": { iso3: "IDN", iso2: "ID", name: "Indonesia", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "364": { iso3: "IRN", iso2: "IR", name: "Iran", macro_region: "Middle East", sub_region: "Southern Asia" },
    "368": { iso3: "IRQ", iso2: "IQ", name: "Iraq", macro_region: "Middle East", sub_region: "Western Asia" },
    "372": { iso3: "IRL", iso2: "IE", name: "Ireland", macro_region: "Europe", sub_region: "Northern Europe" },
    "376": { iso3: "ISR", iso2: "IL", name: "Israel", macro_region: "Middle East", sub_region: "Western Asia" },
    "380": { iso3: "ITA", iso2: "IT", name: "Italy", macro_region: "Europe", sub_region: "Southern Europe" },
    "384": { iso3: "CIV", iso2: "CI", name: "Côte d'Ivoire", macro_region: "Africa", sub_region: "Western Africa" },
    "388": { iso3: "JAM", iso2: "JM", name: "Jamaica", macro_region: "Caribbean", sub_region: "Caribbean" },
    "392": { iso3: "JPN", iso2: "JP", name: "Japan", macro_region: "Asia", sub_region: "Eastern Asia" },
    "400": { iso3: "JOR", iso2: "JO", name: "Jordan", macro_region: "Middle East", sub_region: "Western Asia" },
    "398": { iso3: "KAZ", iso2: "KZ", name: "Kazakhstan", macro_region: "Central Asia", sub_region: "Central Asia" },
    "404": { iso3: "KEN", iso2: "KE", name: "Kenya", macro_region: "Africa", sub_region: "Eastern Africa" },
    "408": { iso3: "PRK", iso2: "KP", name: "North Korea", macro_region: "Asia", sub_region: "Eastern Asia" },
    "410": { iso3: "KOR", iso2: "KR", name: "South Korea", macro_region: "Asia", sub_region: "Eastern Asia" },
    "414": { iso3: "KWT", iso2: "KW", name: "Kuwait", macro_region: "Middle East", sub_region: "Western Asia" },
    "417": { iso3: "KGZ", iso2: "KG", name: "Kyrgyzstan", macro_region: "Central Asia", sub_region: "Central Asia" },
    "418": { iso3: "LAO", iso2: "LA", name: "Laos", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "422": { iso3: "LBN", iso2: "LB", name: "Lebanon", macro_region: "Middle East", sub_region: "Western Asia" },
    "426": { iso3: "LSO", iso2: "LS", name: "Lesotho", macro_region: "Africa", sub_region: "Southern Africa" },
    "428": { iso3: "LVA", iso2: "LV", name: "Latvia", macro_region: "Europe", sub_region: "Northern Europe" },
    "430": { iso3: "LBR", iso2: "LR", name: "Liberia", macro_region: "Africa", sub_region: "Western Africa" },
    "434": { iso3: "LBY", iso2: "LY", name: "Libya", macro_region: "Africa", sub_region: "Northern Africa" },
    "438": { iso3: "LIE", iso2: "LI", name: "Liechtenstein", macro_region: "Europe", sub_region: "Western Europe" },
    "440": { iso3: "LTU", iso2: "LT", name: "Lithuania", macro_region: "Europe", sub_region: "Northern Europe" },
    "442": { iso3: "LUX", iso2: "LU", name: "Luxembourg", macro_region: "Europe", sub_region: "Western Europe" },
    "450": { iso3: "MDG", iso2: "MG", name: "Madagascar", macro_region: "Africa", sub_region: "Eastern Africa" },
    "454": { iso3: "MWI", iso2: "MW", name: "Malawi", macro_region: "Africa", sub_region: "Eastern Africa" },
    "458": { iso3: "MYS", iso2: "MY", name: "Malaysia", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "462": { iso3: "MDV", iso2: "MV", name: "Maldives", macro_region: "Asia", sub_region: "Southern Asia" },
    "466": { iso3: "MLI", iso2: "ML", name: "Mali", macro_region: "Africa", sub_region: "Western Africa" },
    "470": { iso3: "MLT", iso2: "MT", name: "Malta", macro_region: "Europe", sub_region: "Southern Europe" },
    "492": { iso3: "MCO", iso2: "MC", name: "Monaco", macro_region: "Europe", sub_region: "Western Europe" },
    "478": { iso3: "MRT", iso2: "MR", name: "Mauritania", macro_region: "Africa", sub_region: "Western Africa" },
    "480": { iso3: "MUS", iso2: "MU", name: "Mauritius", macro_region: "Africa", sub_region: "Eastern Africa" },
    "484": { iso3: "MEX", iso2: "MX", name: "Mexico", macro_region: "Latin America", sub_region: "Central America" },
    "496": { iso3: "MNG", iso2: "MN", name: "Mongolia", macro_region: "Asia", sub_region: "Eastern Asia" },
    "498": { iso3: "MDA", iso2: "MD", name: "Moldova", macro_region: "Europe", sub_region: "Eastern Europe" },
    "504": { iso3: "MAR", iso2: "MA", name: "Morocco", macro_region: "Africa", sub_region: "Northern Africa" },
    "508": { iso3: "MOZ", iso2: "MZ", name: "Mozambique", macro_region: "Africa", sub_region: "Eastern Africa" },
    "516": { iso3: "NAM", iso2: "NA", name: "Namibia", macro_region: "Africa", sub_region: "Southern Africa" },
    "524": { iso3: "NPL", iso2: "NP", name: "Nepal", macro_region: "Asia", sub_region: "Southern Asia" },
    "528": { iso3: "NLD", iso2: "NL", name: "Netherlands", macro_region: "Europe", sub_region: "Western Europe" },
    "540": { iso3: "NCL", iso2: "NC", name: "New Caledonia", macro_region: "Oceania", sub_region: "Melanesia" },
    "554": { iso3: "NZL", iso2: "NZ", name: "New Zealand", macro_region: "Oceania", sub_region: "Australia and New Zealand" },
    "558": { iso3: "NIC", iso2: "NI", name: "Nicaragua", macro_region: "Latin America", sub_region: "Central America" },
    "562": { iso3: "NER", iso2: "NE", name: "Niger", macro_region: "Africa", sub_region: "Western Africa" },
    "566": { iso3: "NGA", iso2: "NG", name: "Nigeria", macro_region: "Africa", sub_region: "Western Africa" },
    "578": { iso3: "NOR", iso2: "NO", name: "Norway", macro_region: "Europe", sub_region: "Northern Europe" },
    "586": { iso3: "PAK", iso2: "PK", name: "Pakistan", macro_region: "Asia", sub_region: "Southern Asia" },
    "591": { iso3: "PAN", iso2: "PA", name: "Panama", macro_region: "Latin America", sub_region: "Central America" },
    "598": { iso3: "PNG", iso2: "PG", name: "Papua New Guinea", macro_region: "Oceania", sub_region: "Melanesia" },
    "600": { iso3: "PRY", iso2: "PY", name: "Paraguay", macro_region: "Latin America", sub_region: "South America" },
    "604": { iso3: "PER", iso2: "PE", name: "Peru", macro_region: "Latin America", sub_region: "South America" },
    "608": { iso3: "PHL", iso2: "PH", name: "Philippines", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "616": { iso3: "POL", iso2: "PL", name: "Poland", macro_region: "Europe", sub_region: "Eastern Europe" },
    "620": { iso3: "PRT", iso2: "PT", name: "Portugal", macro_region: "Europe", sub_region: "Southern Europe" },
    "630": { iso3: "PRI", iso2: "PR", name: "Puerto Rico", macro_region: "Caribbean", sub_region: "Caribbean" },
    "634": { iso3: "QAT", iso2: "QA", name: "Qatar", macro_region: "Middle East", sub_region: "Western Asia" },
    "642": { iso3: "ROU", iso2: "RO", name: "Romania", macro_region: "Europe", sub_region: "Eastern Europe" },
    "643": { iso3: "RUS", iso2: "RU", name: "Russia", macro_region: "Europe", sub_region: "Eastern Europe" },
    "646": { iso3: "RWA", iso2: "RW", name: "Rwanda", macro_region: "Africa", sub_region: "Eastern Africa" },
    "659": { iso3: "KNA", iso2: "KN", name: "Saint Kitts and Nevis", macro_region: "Caribbean" },
    "662": { iso3: "LCA", iso2: "LC", name: "Saint Lucia", macro_region: "Caribbean" },
    "670": { iso3: "VCT", iso2: "VC", name: "Saint Vincent and the Grenadines", macro_region: "Caribbean" },
    "678": { iso3: "STP", iso2: "ST", name: "São Tomé and Príncipe", macro_region: "Africa", sub_region: "Middle Africa" },
    "682": { iso3: "SAU", iso2: "SA", name: "Saudi Arabia", macro_region: "Middle East", sub_region: "Western Asia" },
    "686": { iso3: "SEN", iso2: "SN", name: "Senegal", macro_region: "Africa", sub_region: "Western Africa" },
    "694": { iso3: "SLE", iso2: "SL", name: "Sierra Leone", macro_region: "Africa", sub_region: "Western Africa" },
    "703": { iso3: "SVK", iso2: "SK", name: "Slovakia", macro_region: "Europe", sub_region: "Eastern Europe" },
    "704": { iso3: "VNM", iso2: "VN", name: "Viet Nam", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "705": { iso3: "SVN", iso2: "SI", name: "Slovenia", macro_region: "Europe", sub_region: "Southern Europe" },
    "706": { iso3: "SOM", iso2: "SO", name: "Somalia", macro_region: "Africa", sub_region: "Eastern Africa" },
    "710": { iso3: "ZAF", iso2: "ZA", name: "South Africa", macro_region: "Africa", sub_region: "Southern Africa" },
    "716": { iso3: "ZWE", iso2: "ZW", name: "Zimbabwe", macro_region: "Africa", sub_region: "Eastern Africa" },
    "724": { iso3: "ESP", iso2: "ES", name: "Spain", macro_region: "Europe", sub_region: "Southern Europe" },
    "728": { iso3: "SSD", iso2: "SS", name: "South Sudan", macro_region: "Africa", sub_region: "Eastern Africa" },
    "729": { iso3: "SDN", iso2: "SD", name: "Sudan", macro_region: "Africa", sub_region: "Northern Africa" },
    "740": { iso3: "SUR", iso2: "SR", name: "Suriname", macro_region: "Latin America", sub_region: "South America" },
    "748": { iso3: "SWZ", iso2: "SZ", name: "Eswatini", macro_region: "Africa", sub_region: "Southern Africa" },
    "752": { iso3: "SWE", iso2: "SE", name: "Sweden", macro_region: "Europe", sub_region: "Northern Europe" },
    "756": { iso3: "CHE", iso2: "CH", name: "Switzerland", macro_region: "Europe", sub_region: "Western Europe" },
    "760": { iso3: "SYR", iso2: "SY", name: "Syria", macro_region: "Middle East", sub_region: "Western Asia" },
    "762": { iso3: "TJK", iso2: "TJ", name: "Tajikistan", macro_region: "Central Asia", sub_region: "Central Asia" },
    "764": { iso3: "THA", iso2: "TH", name: "Thailand", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "768": { iso3: "TGO", iso2: "TG", name: "Togo", macro_region: "Africa", sub_region: "Western Africa" },
    "780": { iso3: "TTO", iso2: "TT", name: "Trinidad and Tobago", macro_region: "Caribbean" },
    "784": { iso3: "ARE", iso2: "AE", name: "United Arab Emirates", macro_region: "Middle East", sub_region: "Western Asia" },
    "788": { iso3: "TUN", iso2: "TN", name: "Tunisia", macro_region: "Africa", sub_region: "Northern Africa" },
    "792": { iso3: "TUR", iso2: "TR", name: "Türkiye", macro_region: "Europe", sub_region: "Western Asia" },
    "795": { iso3: "TKM", iso2: "TM", name: "Turkmenistan", macro_region: "Central Asia", sub_region: "Central Asia" },
    "800": { iso3: "UGA", iso2: "UG", name: "Uganda", macro_region: "Africa", sub_region: "Eastern Africa" },
    "804": { iso3: "UKR", iso2: "UA", name: "Ukraine", macro_region: "Europe", sub_region: "Eastern Europe" },
    "807": { iso3: "MKD", iso2: "MK", name: "North Macedonia", macro_region: "Europe", sub_region: "Southern Europe" },
    "818": { iso3: "EGY", iso2: "EG", name: "Egypt", macro_region: "Africa", sub_region: "Northern Africa" },
    "826": { iso3: "GBR", iso2: "GB", name: "United Kingdom", macro_region: "Europe", sub_region: "Northern Europe" },
    "840": { iso3: "USA", iso2: "US", name: "United States", macro_region: "North America", sub_region: "Northern America" },
    "858": { iso3: "URY", iso2: "UY", name: "Uruguay", macro_region: "Latin America", sub_region: "South America" },
    "860": { iso3: "UZB", iso2: "UZ", name: "Uzbekistan", macro_region: "Central Asia", sub_region: "Central Asia" },
    "862": { iso3: "VEN", iso2: "VE", name: "Venezuela", macro_region: "Latin America", sub_region: "South America" },
    "887": { iso3: "YEM", iso2: "YE", name: "Yemen", macro_region: "Middle East", sub_region: "Western Asia" },
    "894": { iso3: "ZMB", iso2: "ZM", name: "Zambia", macro_region: "Africa", sub_region: "Eastern Africa" },
    "090": { iso3: "SLB", iso2: "SB", name: "Solomon Islands", macro_region: "Oceania", sub_region: "Melanesia" },
    "674": { iso3: "SMR", iso2: "SM", name: "San Marino", macro_region: "Europe", sub_region: "Southern Europe" },
    "688": { iso3: "SRB", iso2: "RS", name: "Serbia", macro_region: "Europe", sub_region: "Southern Europe" },
    "499": { iso3: "MNE", iso2: "ME", name: "Montenegro", macro_region: "Europe", sub_region: "Southern Europe" },
    "585": { iso3: "PLW", iso2: "PW", name: "Palau", macro_region: "Oceania", sub_region: "Micronesia" },
    "583": { iso3: "FSM", iso2: "FM", name: "Micronesia", macro_region: "Oceania", sub_region: "Micronesia" },
    "626": { iso3: "TLS", iso2: "TL", name: "Timor-Leste", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "548": { iso3: "VUT", iso2: "VU", name: "Vanuatu", macro_region: "Oceania", sub_region: "Melanesia" },
    "882": { iso3: "WSM", iso2: "WS", name: "Samoa", macro_region: "Oceania", sub_region: "Polynesia" },
    "776": { iso3: "TON", iso2: "TO", name: "Tonga", macro_region: "Oceania", sub_region: "Polynesia" },
    "854": { iso3: "BFA", iso2: "BF", name: "Burkina Faso", macro_region: "Africa", sub_region: "Western Africa" },
    "732": { iso3: "ESH", iso2: "EH", name: "Western Sahara", macro_region: "Africa", sub_region: "Northern Africa" },
    "690": { iso3: "SYC", iso2: "SC", name: "Seychelles", macro_region: "Africa", sub_region: "Eastern Africa" },
    "834": { iso3: "TZA", iso2: "TZ", name: "Tanzania", macro_region: "Africa", sub_region: "Eastern Africa" },
    "262": { iso3: "DJI", iso2: "DJ", name: "Djibouti", macro_region: "Africa", sub_region: "Eastern Africa" },
    "624": { iso3: "GNB", iso2: "GW", name: "Guinea-Bissau", macro_region: "Africa", sub_region: "Western Africa" },
    // Somaliland: self-declared republic, no UN numeric code — resolved by geo.properties.name in WorldMap
    "XSL": { iso3: "XSL", iso2: "XS", name: "Somaliland", macro_region: "Africa", sub_region: "Eastern Africa" },
    // Special territories
    "010": { iso3: "ATA", iso2: "AQ", name: "Antarctica", macro_region: "Oceania", sub_region: "Antarctica" },
    "304": { iso3: "GRL", iso2: "GL", name: "Greenland", macro_region: "North America", sub_region: "Northern America" },
    "512": { iso3: "OMN", iso2: "OM", name: "Oman", macro_region: "Middle East", sub_region: "Western Asia" },
    "158": { iso3: "TWN", iso2: "TW", name: "Taiwan", macro_region: "Asia", sub_region: "Eastern Asia" },
    // Previously absent · these eight rendered their bare ISO3 code as the display
    // name everywhere the registry is the resolver (audit issue 3).
    "212": { iso3: "DMA", iso2: "DM", name: "Dominica", macro_region: "Caribbean", sub_region: "Caribbean" },
    "254": { iso3: "GUF", iso2: "GF", name: "French Guiana", macro_region: "Latin America", sub_region: "South America" },
    "296": { iso3: "KIR", iso2: "KI", name: "Kiribati", macro_region: "Oceania", sub_region: "Micronesia" },
    "446": { iso3: "MAC", iso2: "MO", name: "Macao", macro_region: "Asia", sub_region: "Eastern Asia" },
    "520": { iso3: "NRU", iso2: "NR", name: "Nauru", macro_region: "Oceania", sub_region: "Micronesia" },
    "584": { iso3: "MHL", iso2: "MH", name: "Marshall Islands", macro_region: "Oceania", sub_region: "Micronesia" },
    "702": { iso3: "SGP", iso2: "SG", name: "Singapore", macro_region: "Asia", sub_region: "South-eastern Asia" },
    "798": { iso3: "TUV", iso2: "TV", name: "Tuvalu", macro_region: "Oceania", sub_region: "Polynesia" },
};


// Reverse lookup: ISO3 → entry
const iso3Registry: Record<string, CountryEntry> = {};
for (const entry of Object.values(registry)) {
    iso3Registry[entry.iso3] = entry;
}

/**
 * Resolve a UN numeric code (from react-simple-maps) to full country info.
 * Returns null if the numeric code is not found.
 */
export function resolveByNumeric(numericCode: string): CountryEntry | null {
    // Pad to 3 digits
    const padded = numericCode.padStart(3, '0');
    return registry[padded] || registry[numericCode] || null;
}

/**
 * Resolve by ISO3 code.
 */
export function resolveByISO3(iso3: string): CountryEntry | null {
    return iso3Registry[iso3.toUpperCase()] || null;
}

/**
 * Get macro-region for an ISO3 code.
 */
export function getMacroRegion(iso3: string): MacroRegion {
    const entry = iso3Registry[iso3];
    return entry?.macro_region || 'Africa'; // conservative default
}

/**
 * Get human-readable display name for ISO3.
 */
export function getDisplayName(iso3: string): string {
    const entry = iso3Registry[iso3];
    return entry?.name || iso3;
}

/**
 * Basic search across country names and ISO codes for the map search bar.
 */
export function searchCountries(query: string): { name: string; iso3: string }[] {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    return Object.values(iso3Registry)
        .filter(entry =>
            entry.name.toLowerCase().includes(q) ||
            entry.iso3.toLowerCase().includes(q) ||
            entry.iso2.toLowerCase().includes(q)
        )
        .map(entry => ({ name: entry.name, iso3: entry.iso3 }));
}

/**
 * Get all countries grouped by macro_region, sorted alphabetically within each group.
 * Optionally filter to only countries that exist in a given set of ISO3 codes.
 */
export function getAllCountriesByRegion(filterSet?: Set<string>): Record<MacroRegion, CountryEntry[]> {
    const grouped: Record<string, CountryEntry[]> = {};
    const regionOrder: MacroRegion[] = ['Europe', 'Asia', 'North America', 'Latin America', 'Africa', 'Middle East', 'Oceania', 'Central Asia', 'Caribbean'];
    for (const r of regionOrder) grouped[r] = [];

    for (const entry of Object.values(iso3Registry)) {
        if (filterSet && !filterSet.has(entry.iso3)) continue;
        if (!grouped[entry.macro_region]) grouped[entry.macro_region] = [];
        grouped[entry.macro_region].push(entry);
    }

    for (const r of Object.keys(grouped)) {
        grouped[r].sort((a, b) => a.name.localeCompare(b.name));
    }

    return grouped as Record<MacroRegion, CountryEntry[]>;
}

export { registry as numericRegistry, iso3Registry };

// XKX Kosovo (non-ISO, user-defined)
registry["383"] = { iso3: "XKX", iso2: "XK", name: "Kosovo", macro_region: "Europe", sub_region: "Southern Europe" };
iso3Registry["XKX"] = registry["383"];

