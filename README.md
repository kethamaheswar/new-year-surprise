# new-year-surprise
A playful New Year 2027 surprise web app deployable on Apache Tomcat
# New Year 2027 Surprise

A polished, responsive New Year prank page with a five-attempt moving-button interaction and a full celebration screen.

## Run locally

```bash
mvn clean package
mvn tomcat7:run
```

Open `http://localhost:8080/new-year-surprise/`.

## Deploy to Tomcat

1. Build the WAR: `mvn clean package`
2. Copy `target/new-year-surprise.war` into Tomcat's `webapps/` directory.
3. Start Tomcat and open `/new-year-surprise/`.
