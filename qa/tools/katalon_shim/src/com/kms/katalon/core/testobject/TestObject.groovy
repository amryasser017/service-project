package com.kms.katalon.core.testobject
import org.openqa.selenium.By
class TestObject {
  String id; String css; String xpath
  TestObject(String id) { this.id = id }
  TestObject addProperty(String name, ConditionType c, String value) { if (name == 'css') css = value; if (name == 'xpath') xpath = value; this }
  By by() { css ? By.cssSelector(css) : By.xpath(xpath) }
  String toString() { css ?: xpath }
}
