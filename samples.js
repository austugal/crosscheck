/* Synthetic sample data. Generated from the CSV files in samples/. No real guests, customers or bookings. */
window.CROSSCHECK_SAMPLES = {
 "hotel": {
  "title": "Hotel: PMS against channel manager",
  "labelA": "PMS",
  "labelB": "Channel manager",
  "hint": "Find bookings that exist in one system only, and bookings where dates, rate, amount or status disagree.",
  "csvA": "Confirmation No,Guest Name,Arrival,Departure,Room Type,Rate Code,Total Amount,Status\n48210031,Marta Oliveira,2027-03-02,2027-03-05,DLX,BAR,612.00,RESERVED\n48210032,James Whitlock,2027-03-02,2027-03-04,STD,CORP,298.00,RESERVED\n48210033,Aiko Tanaka,2027-03-03,2027-03-07,STE,BAR,1480.00,RESERVED\n48210034,Liam Nguyen,2027-03-03,2027-03-04,STD,PROMO,129.00,RESERVED\n48210035,Sofia Almeida,2027-03-04,2027-03-06,DLX,BAR,408.00,CANCELLED\n48210036,Daniel Roche,2027-03-04,2027-03-08,DLX,PKG,956.00,RESERVED\n48210037,Priya Raman,2027-03-05,2027-03-06,STD,BAR,149.00,RESERVED\n48210038,Tom Hargreaves,2027-03-05,2027-03-09,STE,CORP,1320.00,RESERVED\n48210039,Elena Costa,2027-03-06,2027-03-08,DLX,BAR,408.00,RESERVED\n48210041,Noah Fischer,2027-03-07,2027-03-09,STD,BAR,298.00,RESERVED\n",
  "csvB": "Booking Ref;Customer;Check-in;Check-out;Room;Rate Plan;Gross;Booking Status\n48210031;Marta Oliveira;02/03/2027;05/03/2027;DLX;BAR;612,00;Reserved\n48210032;James Whitlock;02/03/2027;04/03/2027;STD;CORP;298,00;Reserved\n48210033;Aiko Tanaka;03/03/2027;07/03/2027;STE;BAR;1.520,00;Reserved\n48210034;Liam Nguyen;03/03/2027;04/03/2027;STD;PROMO;129,00;Reserved\n48210035;Sofia Almeida;04/03/2027;06/03/2027;DLX;BAR;408,00;Reserved\n48210036;Daniel Roche;04/03/2027;08/03/2027;DLX;PKG;956,00;Reserved\n48210037;Priya Raman;05/03/2027;07/03/2027;STD;BAR;149,00;Reserved\n48210038;Tom Hargreaves;05/03/2027;09/03/2027;STE;CORP;1.320,00;Reserved\n48210039;Elena Costa;06/03/2027;08/03/2027;DLX;BAR;408,00;Reserved\n48210040;Grace Mbeki;06/03/2027;07/03/2027;STD;BAR;149,00;Reserved\n48210041;Noah Fischer;07/03/2027;09/03/2027;STD;BAR;298,00;Reserved\n"
 },
 "hotelRefunds": {
  "title": "Hotel: refunds and adjustments",
  "labelA": "PMS",
  "labelB": "Finance ledger",
  "hint": "Find a partial-refund mismatch, a duplicate posting, a refund missing from finance and a ledger-only reversal. Match on Transaction ID, not on reservation number.",
  "csvA": "Transaction ID,Posting Date,Type,Currency,Net Amount\nRF-1001,2027-03-05,REFUND,EUR,-125.00\nRF-1002,2027-03-05,REFUND,EUR,-35.00\nRF-1003,2027-03-05,REFUND,EUR,-45.00\nRF-1004,2027-03-05,REFUND,EUR,-20.00\nRF-1004,2027-03-05,REFUND,EUR,-20.00\nAD-1005,2027-03-05,ADJUSTMENT,EUR,35.00\n",
  "csvB": "Transaction ID;Posting Date;Type;Currency;Net Amount\nRF-1001;05/03/2027;REFUND;EUR;(125,00)\nRF-1002;05/03/2027;REFUND;EUR;-30,00\nRF-1004;05/03/2027;REFUND;EUR;-20,00\nAD-1005;05/03/2027;ADJUSTMENT;EUR;35,00\nRV-1006;05/03/2027;REVERSAL;EUR;22,00\n"
 },
 "retail": {
  "title": "Retail: POS against ERP",
  "labelA": "POS",
  "labelB": "ERP",
  "hint": "Find receipts that never posted to finance, duplicates and totals that changed on the way.",
  "csvA": "Receipt No,Store,Business Date,SKU Count,Total,Tender\nR-100231,Carrum,2027-03-02,3,84.50,CARD\nR-100232,Carrum,2027-03-02,1,19.95,CASH\nR-100233,Frankston,2027-03-02,6,212.40,CARD\nR-100234,Frankston,2027-03-02,2,48.00,CARD\nR-100235,Carrum,2027-03-02,4,133.10,CARD\nR-100236,Mordialloc,2027-03-02,1,9.50,CASH\nR-100237,Mordialloc,2027-03-02,5,176.25,CARD\nR-100238,Frankston,2027-03-02,2,61.80,GIFT\nR-100238,Frankston,2027-03-02,2,61.80,GIFT\nR-100239,Carrum,2027-03-02,3,95.00,CARD\n",
  "csvB": "Document Number,Location,Transaction Date,Units,Net Amount,Payment\nR-100231,Carrum,2027-03-02,3,84.50,CARD\nR-100232,Carrum,2027-03-02,1,19.95,CASH\nR-100233,Frankston,2027-03-02,6,212.40,CARD\nR-100234,Frankston,2027-03-02,2,84.00,CARD\nR-100235,Carrum,2027-03-02,4,133.10,CARD\nR-100237,Mordialloc,2027-03-02,5,176.25,CARD\nR-100238,Frankston,2027-03-02,2,61.80,GIFT\nR-100239,Carrum,2027-03-02,3,95.00,EFTPOS\nR-100240,Carrum,2027-03-02,2,40.00,CARD\n"
 },
 "travel": {
  "title": "Travel: bookings against supplier statement",
  "labelA": "Bookings",
  "labelB": "Supplier statement",
  "hint": "Find charges for cancelled or unknown bookings, and fares or dates that differ from what you sold.",
  "csvA": "PNR,Passenger,Travel Date,Supplier,Fare,Currency,Status\nQK7H2M,Hannah Lee,2027-04-10,Coastline Air,412.00,AUD,TICKETED\nQK7H2N,Marcus Bell,2027-04-10,Coastline Air,412.00,AUD,TICKETED\nRT5P9C,Ines Duarte,2027-04-12,Bayside Rail,96.50,AUD,TICKETED\nRT5P9D,Oliver Grant,2027-04-12,Bayside Rail,96.50,AUD,CANCELLED\nZX3L8W,Chen Wei,2027-04-15,Coastline Air,688.00,AUD,TICKETED\nZX3L8X,Amara Okafor,2027-04-15,Coastline Air,688.00,AUD,TICKETED\nLM2D4F,Peter Novak,2027-04-18,Harbour Ferries,54.00,AUD,TICKETED\nLM2D4G,Yuki Sato,2027-04-18,Harbour Ferries,54.00,AUD,TICKETED\n",
  "csvB": "Record Locator,Traveller,Service Date,Charge,CCY,State\nQK7H2M,Hannah Lee,10 Apr 2027,412.00,AUD,Ticketed\nQK7H2N,Marcus Bell,10 Apr 2027,412.00,AUD,Ticketed\nRT5P9C,Ines Duarte,12 Apr 2027,96.50,AUD,Ticketed\nRT5P9D,Oliver Grant,12 Apr 2027,96.50,AUD,Ticketed\nZX3L8W,Chen Wei,15 Apr 2027,705.00,AUD,Ticketed\nZX3L8X,Amara Okafor,16 Apr 2027,688.00,AUD,Ticketed\nLM2D4F,Peter Novak,18 Apr 2027,54.00,AUD,Ticketed\nLM2D4H,Unknown Passenger,18 Apr 2027,54.00,AUD,Ticketed\n"
 }
};
