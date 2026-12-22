# अपने campaigns की सही तुलना कैसे करें

**[सीधे dashboard खोलें](https://campaign-metrics-in.strollingjaguar128.chatgpt.site)** या [ZIP डाउनलोड करें](https://github.com/Ujju9823/marketing-metrics-calculator/archive/refs/heads/main.zip), उसे extract करें और **index.html** खोलें। आप इसे offline भी इस्तेमाल कर सकते हैं।

## पहले sample से समझें

Meta prospecting में ₹600 खर्च हुए और 10 leads आईं। एक lead ₹60 की पड़ी। इनमें सिर्फ़ 2 qualified थीं, इसलिए एक qualified lead की लागत ₹300 हुई। Search में एक lead ₹150 की पड़ी, लेकिन 6 में से 5 qualified थीं। वहाँ एक qualified lead की लागत ₹180 रही।

Sample में ₹1,900 की एक sale दो बार दर्ज है। Tool उसे एक बार गिनता है। खुद जाँचने के लिए **Import data**, फिर **Ads + CRM**, फिर **Fill with sample** दबाएँ। L014 की सिर्फ़ एक entry में रकम 1900 से 2000 कर दें। **Run comparison** दबाने पर दोनों rows की जानकारी मिलेगी। पहले सही रकम जाँचें और एक अंतिम entry रखें।

## अपना data इस्तेमाल करें

- सिर्फ़ एक campaign का हिसाब चाहिए तो **Calculator** खोलें। जिन leads की जाँच बाकी है उनके लिए Qualified leads वाला field खाली छोड़ें। सभी की जाँच के बाद कोई भी qualified नहीं मिली तो 0 भरें।
- आपके पास हर campaign का कुल खर्च और leads का हिसाब है तो **Import data** में **Summary CSV** चुनें। [इस format](example.csv) में हर campaign की एक row रखें।
- Ads और CRM अलग हैं तो **Ads + CRM** चुनें। [Ads](examples/ads.csv) और [CRM](examples/leads.csv) में एक ही campaign के लिए एक जैसा campaign_id रखें। Dates और lead qualify करने का नियम एक ही रखें।
- एक lead के लिए एक ही lead_id रखें। नाम, फ़ोन, email की जगह L001 जैसा अलग code दें। एक ही lead का status कई बार बदला है तो सबसे हाल वाला सही status रखें। अगर IDs अलग हैं, तो tool एक ही इंसान को दोबारा गिन सकता है।
- जाँच बाकी है तो pending, काम की नहीं है तो unqualified, काम की है तो qualified और sale हो गई है तो won लिखें। सिर्फ़ won में revenue दर्ज करें। एक won lead एक sale गिनी जाती है।
- **Export CSV** से report डाउनलोड करें। इसमें campaign का नाम और ID रहते हैं। इसे public जगह पर शेयर करने से पहले जाँच लें।

अगर कोई दिक्कत आए तो [GitHub पर बताएं](https://github.com/Ujju9823/marketing-metrics-calculator/issues/new/choose)। उदाहरण में सिर्फ़ काल्पनिक data रखें।
