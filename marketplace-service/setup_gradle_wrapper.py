"""
Bootstrap script to download Gradle wrapper files without having Gradle installed.
Run: python setup_gradle_wrapper.py
"""
import os
import urllib.request
import zipfile

WRAPPER_JAR_URL = "https://github.com/gradle/gradle/raw/v8.11.1/gradle/wrapper/gradle-wrapper.jar"
DISTRIBUTION_ZIP = "https://services.gradle.org/distributions/gradle-8.5-bin.zip"
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WRAPPER_DIR = os.path.join(SCRIPT_DIR, "gradle", "wrapper")
WRAPPER_JAR = os.path.join(WRAPPER_DIR, "gradle-wrapper.jar")

def main():
    os.makedirs(WRAPPER_DIR, exist_ok=True)
    if os.path.exists(WRAPPER_JAR):
        print("Gradle wrapper already exists.")
        return
    print("Downloading gradle-wrapper.jar...")
    try:
        urllib.request.urlretrieve(WRAPPER_JAR_URL, WRAPPER_JAR)
        print("Done! Run: gradlew.bat bootRun")
    except Exception as e:
        print(f"Download failed: {e}")
        print("\nManual fix: Download gradle-wrapper.jar from:")
        print(WRAPPER_JAR_URL)
        print(f"Save it to: {WRAPPER_JAR}")

if __name__ == "__main__":
    main()
