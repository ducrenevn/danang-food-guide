# Data contract v0.1 (proposal)
JSON arrays; stable ASCII slug IDs unique per entity type; UTF-8 Vietnamese display names. Null or omitted means unknown, never invented values.
- dishes: id, name, englishName, description, category, mealTimes[], status; future image metadata and dietary notes.
- places: id, name, category, description, area, address, coordinates {lat,lng}, navigationUrl, deliveryLinks {grabFood,shopeeFood}, priceVnd {min,max,unit}, openingHours, recommendationType (personal/researched/convenient/explore), status, sources[], verifiedAt.
- experiences: same location/provenance fields as places; category such as massage; price unit and duration where known.
- dish-places: dishId, placeId, orderNote, priceVnd, sources[], verifiedAt; many-to-many, no duplicate pairs.
- source: url, checkedAt (ISO date), note. Image: path, creator, sourceUrl, license, attribution, alt.
- status: draft/verified/retired. Only verified listings eligible for eventual public visitor view; prototype explicitly shows draft dishes.
Separate static content from local visitor state. Don't infer delivery availability, opening hours, prices or dietary safety. Validate URL scheme and coordinates before rendering map links. No exact hotel coordinates until checked.
