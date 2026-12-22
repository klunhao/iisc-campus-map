# Campus shuttle (Transvahan) timetable

`campuses/iisc/shuttles.json` is written from these files by `node tools/shuttles.mjs`. Never type a time by hand: when IISc publishes a new PDF, replace the text (`pdftotext -layout`) and run it again.

| Source | What it gives | Checked |
| --- | --- | --- |
| [Transvahan-timings.pdf](https://www.iisc.ac.in/wp-content/uploads/2022/08/Transvahan-timings.pdf) (`transvahan-timings.txt`) | Every trip of the six lines | 2026-12-22: still linked from IISc's [campus map page](https://www.iisc.ac.in/about/general-information/campus-map/) |
| [Transvahan-Yellow-Line.pdf](https://www.iisc.ac.in/wp-content/uploads/2023/06/Transvahan-Yellow-Line.pdf) (`transvahan-yellow-line.txt`) | The same Yellow Line page | same |
| [Photo of the board at Maramma Circle](https://commons.wikimedia.org/wiki/File:Transvahan_Map,_Indian_Institute_of_Science,_Bangalore_(2025).jpg), 9 October 2025 | The stops of five lines, in order; the Blue Line's times, the same as the PDF in every row; its QR code opens the first PDF | read at full size |
| [Tender, July 2025](https://www.iisc.ac.in/wp-content/uploads/2025/07/E-Rikshaw-Open-Tender-1.pdf) | Free to passengers; Monday to Saturday; the same lines and ends | read |
| [Tender, June 2026](https://www.iisc.ac.in/wp-content/uploads/2026/06/BATTERY-OPERATED-e-Vehicle-SERVICES-8-Seater.pdf) | Still Monday to Saturday, the same six lines, but **other breaks**: 10:30 to 10:45, 12:00 to 12:30, 3:30 to 3:45, and shorter trips | read. No timetable made from it was found, so the map keeps the published one and says so |

Read as printed, except: the PDF prints "11.45 PM", "11.50 PM" and the like between 11.30 AM and 12.05 PM; they are AM. The timetable's "ATM Gate" is the Security Gate, "Ramaiah Gate" the CVH Gate. The Orange Line's end is Ashwini Hostel in the timetable and Sarvam Complex on the board; the map names the timetable's end and lists the board's stops. The Yellow Line is not on the board, so only its ends are known.
