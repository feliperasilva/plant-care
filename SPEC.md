
# PlantCare — Smart Plant Care Assistant

## 1. Project Name

**PlantCare — Smart Plant Care Assistant**

## 2. Project Description

PlantCare is a mobile application designed to help users take care of their plants by organizing plant information, managing watering schedules, recording watering activities, and monitoring local weather forecasts.

Many people forget to water their plants or have difficulty maintaining a consistent care routine. Additionally, plants kept outdoors may be exposed to excessive rainfall, which can be harmful to certain species. PlantCare aims to solve these problems by providing a simple and organized way to manage plant care.

Users will be able to register their plants, take photos, configure watering intervals, record watering activities, and receive local notifications reminding them when plants need attention. The application will also integrate with an external weather API to retrieve local forecasts and warn users when rain is expected and their rain-sensitive plants may require protection.

The application is intended for beginners, plant enthusiasts, and anyone who wants to organize the care of multiple plants.

PlantCare will be developed as a mobile application using React Native and Expo. Plant information will be stored locally on the device, while weather forecasts will be retrieved from an external API. The application will use native device capabilities such as the camera, GPS location services, and local notifications.

## 3. Main Features

### 3.1. Plant Registration and Management — Essential

Users will be able to register, view, edit, and delete plants.

Each plant will include a name, an optional species, an optional description, a photo, a watering interval, a last watering date, and a rain sensitivity setting.

This feature will allow users to organize their plant collections and access relevant information about each plant.

### 3.2. Plant Photography — Essential

Users will be able to take photos of their plants using the device camera or select existing images from the photo library.

Photos will be associated with individual plant records, making it easier to recognize and organize plants.

Adding a photo will be optional, and the application must remain functional if camera permission is denied.

### 3.3. Watering Schedule and Tracking — Essential

Users will be able to configure watering intervals for individual plants.

The application will calculate the next expected watering date based on the last recorded watering date and the configured interval. It will identify plants that need watering and plants whose watering schedules are overdue.

Users will be able to mark plants as watered and view their watering history. Recording a watering activity will update the last watering date and recalculate the next expected watering date.

### 3.4. Local Watering Notifications — Essential

The application will use local notifications to remind users when their plants are due for watering.

Users will be able to enable or disable reminders. Notifications should be updated when watering schedules change and canceled when they are no longer needed, where supported.

If notification permission is denied, users will still be able to view watering schedules within the application.

### 3.5. Weather Forecast Integration — Essential

PlantCare will integrate with an external weather API, such as Open-Meteo, to retrieve local weather forecasts.

The application will display relevant weather information, including precipitation probability and predicted precipitation amounts when available.

Users will be able to view the forecast for their selected location and check when the forecast was last updated.

The weather integration will help users anticipate rainfall and make better decisions about protecting their plants.

Proposed API: https://open-meteo.com/en/docs

### 3.6. Rain Sensitivity and Rain Alerts — Essential

Users will be able to mark individual plants as sensitive to rain.

The application will compare weather forecasts with the rain sensitivity settings of registered plants. When forecast conditions meet the configured warning criteria, PlantCare will display an alert identifying plants that may require protection.

For example, the application may display the message: "Rain is expected in your area. Check your rain-sensitive plants and protect them if necessary."

Alerts will be presented as warnings rather than guarantees because weather forecasts can change and not every plant is equally exposed to rainfall.

Automatic weather-triggered notifications may be added later if time permits.

### 3.7. Location-Based Weather Forecasts — Essential

The application will use the device's GPS location services to obtain geographic coordinates for local weather forecasts when the user grants permission.

If location permission is denied or GPS is unavailable, users will be able to enter a city or select a location manually.

Location access will be used only when necessary for weather functionality. Background location tracking will not be required.

### 3.8. Local Data Storage — Essential

Plant information, watering schedules, and watering history will be stored locally on the device.

The application will preserve saved information between sessions and allow users to manage their plants without an internet connection.

Weather information may also be cached locally so that the most recently retrieved forecast can be displayed when the network is temporarily unavailable. Cached forecasts must be clearly distinguished from newly retrieved data.

### 3.9. Dashboard — Essential

The dashboard will provide an overview of the user's plant collection and care activities.

It will display the total number of plants, watering activities due today, overdue watering schedules, a weather summary, and relevant rain alerts.

Users will be able to access their plant collection, register new plants, and identify which plants require attention.

### 3.10. Optional Improvements

If time permits, the application may include plant search and filtering, care notes, additional weather information, automatic local notifications for forecast rainfall, and automatic plant species identification from photos via the PlantNet API.

These improvements will only be implemented after the essential features are functional.

## 4. Native APIs and Device Capabilities

### 4.1. Camera API

**Capability:** Access to the device camera through native operating system APIs.

**Why it is needed:** Photos help users identify and organize individual plants.

**How it contributes:** Users will be able to capture photos and associate them with plant records. The application may also support selecting existing photos from the device's photo library.

**Proposed implementation:** Expo Camera and/or Expo Image Picker.

### 4.2. GPS and Location Services

**Capability:** Access to geographic coordinates through native location APIs.

**Why it is needed:** The weather API requires geographic coordinates to retrieve relevant local forecasts.

**How it contributes:** The application will obtain the user's location and use it to request weather forecasts. If location permission is denied, manual location selection will provide an alternative.

**Proposed implementation:** Expo Location.

### 4.3. Local Notifications API

**Capability:** Schedule notifications through the mobile operating system.

**Why it is needed:** Users may forget when their plants need watering.

**How it contributes:** The application will schedule reminders based on each plant's watering interval and notify users when watering activities are due.

**Proposed implementation:** Expo Notifications.

### 4.4. Local File Storage

**Capability:** Store and retrieve files on the mobile device.

**Why it is needed:** Plant photos must remain available after the application is closed or restarted.

**How it contributes:** The application will store photos locally and associate their file references with the corresponding plant records.

**Proposed implementation:** Expo FileSystem or another compatible local storage solution.

### 4.5. Local Database

**Capability:** Persistent structured data storage through device database APIs.

**Why it is needed:** Plant information and watering history must remain available between application sessions.

**How it contributes:** The application will store and retrieve plant records, watering schedules, watering history, and user preferences without requiring a remote database.

**Proposed implementation:** Expo SQLite.

### 4.6. External Weather API

**Capability:** Retrieve weather forecast data over HTTPS from an external meteorological service.

**Why it is needed:** The application needs precipitation forecasts to identify periods when rain-sensitive plants may require protection.

**How it contributes:** The weather API will provide forecast information, including precipitation probability and predicted precipitation amounts when available. PlantCare will process this information and display warnings when forecast conditions meet the configured rain alert criteria.

**Proposed implementation:** Open-Meteo API or another suitable weather provider.

The application will handle network errors and unavailable forecast data gracefully. Weather functionality will not prevent users from managing plants or recording watering activities.

### 4.7. External Plant Identification API

**Capability:** Identify plant species from user-submitted photos over HTTPS using an external botanical identification service.

**Why it is needed:** Beginners may not know the exact species of their plants when registering them.

**How it contributes:** The backend will proxy photo identification requests to the external API (protecting the API key) and suggest matching species to pre-fill plant registration details.

**Proposed implementation:** PlantNet API (https://my.plantnet.org/pricing).

The application will handle network errors, rate/quota limits, and unavailable identification results gracefully without blocking manual plant registration.
