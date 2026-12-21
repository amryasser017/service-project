package com.kms.katalon.core.webui.driver
import org.openqa.selenium.WebDriver
class DriverFactory { static WebDriver driver; static WebDriver getWebDriver() { if (!driver) throw new IllegalStateException('Browser is not opened'); driver } }
