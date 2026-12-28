
# CurrencyFlow - Live Currency Converter

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)
![REST API](https://img.shields.io/badge/REST_API-10B981?style=for-the-badge)

## Project Overview

CurrencyFlow is a responsive currency converter
web application designed to provide frequently
refreshed global currency exchange rates.

The application integrates the Exchangerate.dev
API to retrieve exchange rate information and
perform cross-currency conversions.

It includes market monitoring, historical
exchange rate visualization, currency search,
theme customization and local conversion history.

## Features

- Global currency conversion
- Support for multiple international currencies
- Frequently refreshed exchange rates
- Automatic currency conversion
- Currency search functionality
- Currency swap functionality
- Automatic API refresh every 60 seconds
- Manual exchange rate refresh
- Market open and closed status
- Automatic refresh countdown
- Market data delay information
- Seven-day historical exchange rate charts
- Highest and lowest historical rates
- Percentage change calculation
- Dark and light mode
- Persistent theme preferences
- Conversion history
- Reuse and delete previous conversions
- Browser localStorage integration
- Responsive website design
- API error handling
- Cached and stale data warnings

## Technologies Used

| Technology | Purpose |
|------------|---------|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Application functionality |
| REST API | Exchange rate retrieval |
| Exchangerate.dev | Currency exchange data |
| Chart.js | Historical data visualization |
| localStorage | Browser data persistence |
| Git | Version control |
| GitHub | Source code hosting |
| VS Code | Development environment |

## Project Screenshots

### Homepage

![Homepage](screenshots/homepage.png)

### Currency Conversion

![Currency Conversion](screenshots/currency-conversion.png)

### Market Information

![Market Information](screenshots/market-status.png)

### Historical Exchange Rate Chart

![Historical Chart](screenshots/historical-chart.png)

### Light Mode

![Light Mode](screenshots/light-mode.png)

### Conversion History

![Conversion History](screenshots/conversion-history.png)

### Mobile Responsive Design

![Mobile View](screenshots/mobile-view.png)

## System Architecture

```mermaid
flowchart TD
    A[User Interface] --> B[JavaScript Application]
    B --> C[Currency Conversion Engine]
    B --> D[Market Monitoring]
    B --> E[Historical Rate Module]
    B --> F[Theme Management]
    B --> G[Conversion History]
    C --> H[Exchangerate.dev API]
    D --> H
    E --> H
    E --> I[Chart.js]
    F --> J[Browser localStorage]
    G --> J
```

## Currency Conversion Formula

The application retrieves exchange rates
relative to USD.

Cross-currency exchange rate:

Rate = Target Currency Rate / Source Currency Rate

Converted Amount:

Converted Amount = Input Amount x Rate

This allows conversions between supported
currencies without requesting a new API response
for every conversion.

## API Integration

API Provider:

https://exchangerate.dev/

Latest exchange rate endpoint:

https://api.exchangerate.dev/v1/latest/USD

The application requests exchange rates for
supported currency symbols and calculates
cross-currency values locally.

## Exchange Rate Refresh

- Automatic refresh interval: 60 seconds
- Manual refresh option
- Minimum request cooldown
- Automatic refresh pauses in hidden tabs
- Market data timestamps displayed separately

The API may provide market rates delayed by
approximately 15 minutes.

Refreshing the application does not remove
the provider's market data delay.

## Historical Data Visualization

Historical exchange rates are retrieved
from the API for the previous seven completed
UTC dates.

Chart.js is used to visualize exchange rate
trends.

Historical data is loaded manually to reduce
unnecessary API requests.

## Local Storage

The application uses browser localStorage
to store:

- Selected website theme
- Latest 10 saved currency conversions

No database or user registration is required.

## Project Structure

```text
currency-flow/
|
|-- assets/
|-- screenshots/
|-- index.html
|-- style.css
|-- script.js
|-- currencies.js
|-- search.css
|-- market.css
|-- market.js
|-- history.css
|-- history.js
|-- theme.css
|-- theme.js
|-- conversion-history.css
|-- conversion-history.js
|-- README.md
|-- .gitignore
```

## How to Run Locally

1. Download or clone this repository.
2. Open the project folder in VS Code.
3. Install the Live Server extension.
4. Right-click index.html.
5. Select Open with Live Server.
6. Open the website in your browser.

An internet connection is required to retrieve
exchange rates and load Chart.js.

## Limitations

- Exchange rates may be delayed.
- API usage is subject to provider limits.
- Some currency symbols may be unsupported.
- Historical data depends on API availability.
- Browser storage is specific to each website
  origin and browser.
- Internet access is required for fresh rates.
- Indicative rates may differ from actual bank
  or financial institution rates.

## Future Enhancements

- Additional supported currencies
- Extended historical chart periods
- Currency comparison dashboard
- Exchange rate alerts
- Favourite currency pairs
- Offline application support
- Progressive Web App integration

## Developer

Developed by Parkesh S

## Disclaimer

CurrencyFlow is an educational and portfolio
project.

Exchange rates are indicative and are not
intended for financial settlement or trading.

Exchange rate data is provided by Exchangerate.dev.
