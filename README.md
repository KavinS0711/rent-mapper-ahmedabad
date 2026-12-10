<picture><source media="(prefers-color-scheme: dark)" srcset="https://nextwork.ai/static/nextwork-logo-paper.svg" /><img src="https://nextwork.ai/static/nextwork-logo-leather.svg" alt="NextWork" width="300" /></picture>

# Build a Crowdsourced Rent Map

**Live Web App:** [ahmedabad-rent.netlify.app](https://ahmedabad-rent.netlify.app)

**Project Link:** [View Project](https://nextwork.ai/projects/a2eafa1c-e6af-42cb-9f09-2cd05725076c)

**Author:** Kavin

---

![](https://nextwork.ai/kavin-s/uploads/a2eafa1c-e6af-42cb-9f09-2cd05725076c_0sb5dylh)

## Identifying a Local Rent Transparency Need

### The city and rent-data problem

My city is Ahmedabad. Clearer local rent data would help both property owners and tenants because there is a lot of discrepencies with regard to the matter, along with huge fluctuations depending on locality within the city.

## Launching an Interactive City Rent Map

### Setting up Claude Code and the map

In this step, I'm setting up Claude Code and getting the map.

## Designing a Minimal Anonymous Data Store

### Creating the secure pins schema

In this step, I'm setting up an external database using Supabase so that I can store the pin even after the browser is closed.

### Supabase project setup

I created a database on the free plan.

![Designing a Minimal Anonymous Data Store](https://nextwork.ai/kavin-s/uploads/a2eafa1c-e6af-42cb-9f09-2cd05725076c_44uu5kth)

## Securing Anonymous Pin Submissions with RLS

### Connecting the map to Supabase

In this step, I'm connecting index.html to my database and watching it block the insert attempt so that I can verify all previous steps are working properly, and further change settings to save a pin that will remain after the reload.

### Understanding the intentional RLS failure

The insert failed because the database still needs an insert policy to allow it through.

![Securing Anonymous Pin Submissions with RLS](https://nextwork.ai/kavin-s/uploads/a2eafa1c-e6af-42cb-9f09-2cd05725076c_5q03p3d9)

## Preventing Spam While Protecting Privacy

### Rate limiting and delete-access protection

In this step, I'm setting up a private rate limit so that I can prevent people from spamming.

![Preventing Spam While Protecting Privacy](https://nextwork.ai/kavin-s/uploads/a2eafa1c-e6af-42cb-9f09-2cd05725076c_5aqn1doj)

## Deploying a Shareable Rent Map

### Publishing the map with Netlify

In this step, I'm publishing the rent map online through a public Netlify.app URL so that I can spread the rent map and accept real user inputs

![Deploying a Shareable Rent Map](https://nextwork.ai/kavin-s/uploads/a2eafa1c-e6af-42cb-9f09-2cd05725076c_mb51pz2d)

## Adding Privacy-Aware Local Rent Insights

### Comparing the two-bed median with local pricing

In this project extension, I compared listings with a 1km radius and observed the median

![Adding Privacy-Aware Local Rent Insights](https://nextwork.ai/kavin-s/uploads/a2eafa1c-e6af-42cb-9f09-2cd05725076c_q16u7cqy)

## Reflecting on Full-Stack Security and Delivery

### Tools and concepts learned

The key tools I used include Claude Code for coding, Supabase for storing information in a database and netlify for hosting.

### Project timeline and challenge

This project took me approximately 1.5 hour. The most challenging part was connecting all the different platforms together.

### Next learning goal

I did this project today to learn how to work with databases and hosting.
