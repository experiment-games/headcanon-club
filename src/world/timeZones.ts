// Where on the earth a time zone is. A browser knows the zone of its device, so nobody has to be asked where they live, and
// nothing has to be sent. The lists are from the coordinates in the tz database, with older names that some browsers use.

/** By area, as in Africa/Johannesburg. */
type Zones = Record<string, string>;

/** Zones in the southern hemisphere, where it is winter in the middle of the year. */
const SOUTHERN_ZONES: Zones = {
  Africa: `
    Gaborone Johannesburg Maputo Maseru Mbabane Windhoek
  `,
  America: `
    Argentina/Buenos_Aires Argentina/Catamarca Argentina/ComodRivadavia Argentina/Cordoba Argentina/Jujuy
    Argentina/La_Rioja Argentina/Mendoza Argentina/Rio_Gallegos Argentina/Salta Argentina/San_Juan
    Argentina/San_Luis Argentina/Tucuman Argentina/Ushuaia Asuncion Buenos_Aires Catamarca Cordoba
    Coyhaique Jujuy Mendoza Montevideo Punta_Arenas Rosario Santiago Sao_Paulo
  `,
  Antarctica: `
    Casey Davis DumontDUrville Macquarie Mawson McMurdo Palmer Rothera South_Pole Syowa Troll Vostok
  `,
  Atlantic: `
    South_Georgia Stanley
  `,
  Australia: `
    ACT Adelaide Brisbane Broken_Hill Canberra Currie Eucla Hobart LHI Lord_Howe Melbourne NSW Perth
    Queensland South Sydney Tasmania Victoria West Yancowinna
  `,
  Brazil: `
    East
  `,
  Chile: `
    Continental EasterIsland
  `,
  Indian: `
    Kerguelen
  `,
  Pacific: `
    Auckland Chatham Easter Gambier Norfolk Pitcairn
  `,
};

/**
 * Zones around the equator, where there is no winter. They are less than 22.4 degrees away from it, so that India counts as
 * north: its zone is called after a city in the far south of where it does have a winter.
 */
const TROPICAL_ZONES: Zones = {
  Africa: `
    Abidjan Accra Addis_Ababa Asmara Asmera Bamako Bangui Banjul Bissau Blantyre Brazzaville Bujumbura
    Conakry Dakar Dar_es_Salaam Djibouti Douala Freetown Harare Juba Kampala Khartoum Kigali Kinshasa
    Lagos Libreville Lome Luanda Lubumbashi Lusaka Malabo Mogadishu Monrovia Nairobi Ndjamena Niamey
    Nouakchott Ouagadougou Porto-Novo Sao_Tome Timbuktu
  `,
  America: `
    Anguilla Antigua Araguaina Aruba Bahia Bahia_Banderas Barbados Belem Belize Boa_Vista Bogota
    Campo_Grande Cancun Caracas Cayenne Cayman Costa_Rica Cuiaba Curacao Dominica Eirunepe El_Salvador
    Fortaleza Grand_Turk Grenada Guadeloupe Guatemala Guayaquil Guyana Jamaica Kralendijk La_Paz Lima
    Lower_Princes Maceio Managua Manaus Marigot Martinique Merida Mexico_City Montserrat Noronha Panama
    Paramaribo Port-au-Prince Port_of_Spain Porto_Acre Porto_Velho Puerto_Rico Recife Rio_Branco Santarem
    Santo_Domingo St_Barthelemy St_Kitts St_Lucia St_Thomas St_Vincent Tegucigalpa Tortola Virgin
  `,
  Asia: `
    Aden Bangkok Brunei Colombo Dili Ho_Chi_Minh Hong_Kong Jakarta Jayapura Kuala_Lumpur Kuching Macao
    Macau Makassar Manila Phnom_Penh Pontianak Rangoon Saigon Singapore Ujung_Pandang Vientiane Yangon
  `,
  Atlantic: `
    Cape_Verde St_Helena
  `,
  Australia: `
    Darwin Lindeman North
  `,
  Brazil: `
    Acre DeNoronha West
  `,
  Indian: `
    Antananarivo Chagos Christmas Cocos Comoro Mahe Maldives Mauritius Mayotte Reunion
  `,
  Mexico: `
    General
  `,
  Pacific: `
    Apia Bougainville Chuuk Efate Enderbury Fakaofo Fiji Funafuti Galapagos Guadalcanal Guam Honolulu
    Johnston Kanton Kiritimati Kosrae Kwajalein Majuro Marquesas Nauru Niue Noumea Pago_Pago Palau
    Pohnpei Ponape Port_Moresby Rarotonga Saipan Samoa Tahiti Tarawa Tongatapu Truk Wake Wallis Yap
  `,
  US: `
    Hawaii Samoa
  `,
};

export type Region = 'north' | 'tropics' | 'south';

function hasZone(zones: Zones, timeZone: string): boolean {
  const [area, ...city] = timeZone.split('/');

  return zones[area]?.split(/\s+/).includes(city.join('/')) ?? false;
}

/** An unknown zone counts as north, where most people live. */
export function findRegion(timeZone: string): Region {
  if (hasZone(SOUTHERN_ZONES, timeZone)) {
    return 'south';
  }

  return hasZone(TROPICAL_ZONES, timeZone) ? 'tropics' : 'north';
}
