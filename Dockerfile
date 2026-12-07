FROM eclipse-temurin:21-jdk
WORKDIR /app
COPY . .
ADD https://repo1.maven.org/maven2/org/postgresql/postgresql/42.7.4/postgresql-42.7.4.jar lib/postgresql-42.7.4.jar
RUN javac -encoding UTF-8 -cp "lib/postgresql-42.7.4.jar:." *.java
CMD java -cp ".:lib/postgresql-42.7.4.jar" BankServer ${PORT:-8080}
